from typing import List, Optional, Dict, Any
from datetime import datetime
from sqlalchemy.orm import Session, joinedload, selectinload
from sqlalchemy import or_, func

from app.models.package import Package
from app.models.package_price_chart import PackagePriceChart, PackagePriceChartHotel
from app.models.media import MediaAsset
from app.models.holiday_type import HolidayType
from app.models.inclusion_exclusion import Inclusion, Exclusion
from app.models.blog import BlogPost, Tag
from app.schemas.package import PackageCreate, PackageUpdate
from app.utils.slug import create_slug, ensure_unique_slug, update_slug_if_name_changed
from app.utils.ordering import ensure_normalized_order, apply_page_reorder
from app.core.cloudflare_config import cloudflare_settings

class PackageService:
    @staticmethod
    def _apply_ordering(query, order_by: Optional[str], order: str = "desc"):
        """
        Apply sorting. Default is the manual order (`order_index` ascending, lower = first),
        with newest-first as the tiebreaker. `order` is ignored for the manual order.
        """
        desc = order == "desc"
        columns = {
            "name": Package.name,
            "price": Package.price,
            "duration_days": Package.duration_days,
            "created_at": Package.created_at,
        }
        if order_by in columns:
            col = columns[order_by]
            return query.order_by(col.desc() if desc else col.asc(), Package.id.desc())
        return query.order_by(Package.order_index.asc(), Package.created_at.desc(), Package.id.desc())

    def _get_cloudflare_image_url(self, image_id: str, variant: str = "medium") -> Optional[str]:
        """
        Generate Cloudflare Images delivery URL.
        """
        if not image_id:
            return None
        return f"{cloudflare_settings.delivery_url}/{image_id}/{variant}"

    def get_packages(self, db: Session, skip: int = 0, limit: int = 100, order_by: str = "order_index", order: str = "asc", tag: Optional[str] = None, package_type: Optional[str] = None) -> List[Package]:
        """
        Retrieve all packages with pagination and ordering.
        MEMORY FIX: Only load essential relationships to prevent OOM
        """
        ensure_normalized_order(db, Package)
        query = db.query(Package).options(
            joinedload(Package.country),
            selectinload(Package.countries),
            selectinload(Package.holiday_types),
            selectinload(Package.tags)
            # Other relationships (inclusion_items, exclusion_items) are lazy-loaded on access
        ).filter(Package.is_active == True)

        if package_type:
            query = query.filter(Package.package_type == package_type)

        if tag:
            query = query.filter(Package.tags.any(Tag.slug == tag))
            
        query = self._apply_ordering(query, order_by, order)

        return query.offset(skip).limit(limit).all()

    def get_paginated_packages(
        self,
        db: Session,
        page: int = 1,
        limit: int = 10,
        search: Optional[str] = None,
        country_id: Optional[int] = None,
        package_type: Optional[str] = None,
        include_inactive: bool = True,
        order_by: str = "order_index",
        order: str = "asc",
    ):
        """
        Retrieve paginated packages with search and filtering for admin panel.
        Returns (items, total_count).
        """
        from app.models.country import Country
        ensure_normalized_order(db, Package)
        query = db.query(Package).options(
            joinedload(Package.country),
            selectinload(Package.countries),
            selectinload(Package.holiday_types),
            selectinload(Package.tags)
        )

        if not include_inactive:
            query = query.filter(Package.is_active == True)

        if package_type:
            query = query.filter(Package.package_type == package_type)

        if country_id:
            query = query.filter(
                or_(
                    Package.country_id == country_id,
                    Package.countries.any(Country.id == country_id)
                )
            )

        if search and search.strip():
            term = f"%{search.strip()}%"
            query = query.outerjoin(Package.country).filter(
                or_(
                    Package.name.ilike(term),
                    Package.slug.ilike(term),
                    Country.name.ilike(term)
                )
            )

        total = query.count()

        query = self._apply_ordering(query, order_by, order)

        skip = (page - 1) * limit if page > 0 else 0
        items = query.offset(skip).limit(limit).all()

        return items, total
    
    def get_packages_by_country(self, db: Session, country_id: int, skip: int = 0, limit: int = 100, package_type: Optional[str] = None) -> List[Package]:
        """
        Retrieve all packages for a specific country with pagination.
        Includes packages where the country is either the primary destination
        or one of the additional destinations (via the package_countries M2M table).
        """
        from app.models.country import Country
        query = db.query(Package).options(
            joinedload(Package.country),
            selectinload(Package.countries),
            selectinload(Package.holiday_types),
            selectinload(Package.tags)
        ).filter(
            Package.is_active == True,
            or_(
                Package.country_id == country_id,
                Package.countries.any(Country.id == country_id)
            )
        )
        if package_type:
            query = query.filter(Package.package_type == package_type)

        query = self._apply_ordering(query, "order_index")
        return query.offset(skip).limit(limit).all()
    
    def get_featured_packages(self, db: Session, skip: int = 0, limit: int = 100, country: Optional[str] = None, tag: Optional[str] = None, package_type: Optional[str] = None) -> List[Package]:
        """
        Retrieve featured packages with pagination, optionally filtered by country, tag, or package_type.
        """
        query = db.query(Package).filter(
            Package.is_active == True,
            Package.is_featured == True
        )

        if package_type:
            query = query.filter(Package.package_type == package_type)

        if country:
            from app.models.country import Country
            query = query.filter(
                or_(
                    Package.country.has(Country.name.ilike(f"%{country}%")),
                    Package.countries.any(Country.name.ilike(f"%{country}%"))
                )
            )

        if tag:
            query = query.filter(Package.tags.any(Tag.slug == tag))

        return query.options(
            joinedload(Package.country),
            selectinload(Package.countries),
            selectinload(Package.holiday_types),
            selectinload(Package.inclusion_items),
            selectinload(Package.tags)
        ).order_by(Package.order_index.asc(), Package.created_at.desc(), Package.id.desc()).offset(skip).limit(limit).all()

    def get_packages_by_holiday_type(self, db: Session, holiday_type_id: int, skip: int = 0, limit: int = 100) -> List[Package]:
        """
        Retrieve all packages for a specific holiday type with pagination.
        """
        return db.query(Package).options(
            joinedload(Package.country),
            selectinload(Package.countries),
            selectinload(Package.holiday_types),
            selectinload(Package.tags)
        ).filter(
            Package.holiday_types.any(HolidayType.id == holiday_type_id),
            Package.is_active == True
        ).order_by(Package.order_index.asc(), Package.created_at.desc(), Package.id.desc()).offset(skip).limit(limit).all()

    def reorder_packages(self, db: Session, orders: List[dict]) -> bool:
        """
        Bulk-update order_index. Expects [{"id": 1, "order_index": 0}, ...].
        """
        return apply_page_reorder(db, Package, orders)

    def get_package(self, db: Session, package_id: int) -> Optional[Package]:
        """
        Retrieve a specific package by ID.
        """
        return db.query(Package).options(
            joinedload(Package.country),
            selectinload(Package.countries),
            selectinload(Package.blog_posts)
            # Removed joinedload(Package.holiday_types) - causes circular loading
        ).filter(Package.id == package_id).first()
    
    def get_package_by_slug(self, db: Session, slug: str) -> Optional[Package]:
        """
        Retrieve a specific package by slug.
        """
        return db.query(Package).options(
            selectinload(Package.price_charts),
            selectinload(Package.country),
            selectinload(Package.blog_posts)
        ).filter(Package.slug == slug, Package.is_active == True).first()

    
    def get_comprehensive_package_by_slug(self, db: Session, slug: str) -> Optional[Package]:
        """
        Retrieve a package with ALL relationships eagerly loaded for the tour page.
        This includes: country, holiday_types, media_assets, itinerary_items (with hotels, 
        attractions, activities), inclusion_items, exclusion_items, hotels, attractions, 
        reviews, and price_charts.
        """
        from app.models.itinerary import ItineraryItem
        from app.models.hotel import Hotel
        from app.models.attraction import Attraction
        from app.models.amenity import Amenity
        from app.models.activity import Activity
        
        package = db.query(Package).options(
            # Load country (many-to-one is safe for joinedload)
            joinedload(Package.country),
            # Load additional countries (collection)
            selectinload(Package.countries),
            # Load holiday types (collection)
            selectinload(Package.holiday_types),
            # Load media assets (collection)
            selectinload(Package.media_assets),
            # Load tags (collection)
            selectinload(Package.tags),
            # Load itinerary items with nested relationships (collections)
            selectinload(Package.itinerary_items).selectinload(ItineraryItem.hotels).joinedload(Hotel.country),
            selectinload(Package.itinerary_items).selectinload(ItineraryItem.hotels).selectinload(Hotel.amenities),
            selectinload(Package.itinerary_items).selectinload(ItineraryItem.hotels).selectinload(Hotel.media_assets),
            selectinload(Package.itinerary_items).selectinload(ItineraryItem.attractions).joinedload(Attraction.country),
            selectinload(Package.itinerary_items).selectinload(ItineraryItem.custom_activities),
            selectinload(Package.itinerary_items).selectinload(ItineraryItem.linked_activities).selectinload(Activity.countries),
            # Load inclusions and exclusions (collections)
            selectinload(Package.inclusion_items),
            selectinload(Package.exclusion_items),
            # Load hotels with amenities and country (collections)
            selectinload(Package.hotels).joinedload(Hotel.country),
            selectinload(Package.hotels).selectinload(Hotel.amenities),
            selectinload(Package.hotels).selectinload(Hotel.media_assets),
            # Load attractions with country (collection)
            selectinload(Package.attractions).joinedload(Attraction.country),
            # Load reviews (only approved ones) (collection)
            selectinload(Package.reviews),
            # Load price charts with hotel options and hotel country (collections)
            selectinload(Package.price_charts).selectinload(PackagePriceChart.hotel_options).joinedload(PackagePriceChartHotel.hotel).joinedload(Hotel.country),
            # Load linked blog posts
            selectinload(Package.blog_posts),
        ).filter(
            Package.slug == slug,
            Package.is_active == True
        ).first()
        
        if package:
            # Helper to set image_url on hotel objects
            def set_hotel_image_url(hotel):
                if not hotel:
                    return
                image_url = None
                if hotel.image_id:
                    image_url = self._get_cloudflare_image_url(hotel.image_id)
                elif hasattr(hotel, 'media_assets') and hotel.media_assets:
                    for media in hotel.media_assets:
                        if media.is_active:
                            if media.storage_key:
                                image_url = self._get_cloudflare_image_url(media.storage_key)
                                break
                elif getattr(hotel, 'cover_image', None):
                    image_url = hotel.cover_image
                setattr(hotel, 'image_url', image_url)
 
            # Helper to set image_url on attraction objects
            def set_attraction_image_url(attraction):
                if not attraction:
                    return
                image_url = None
                if attraction.image_id:
                    image_url = self._get_cloudflare_image_url(attraction.image_id)
                elif hasattr(attraction, 'media_assets') and attraction.media_assets:
                    for media in attraction.media_assets:
                        if media.is_active:
                            if media.storage_key:
                                image_url = self._get_cloudflare_image_url(media.storage_key)
                                break
                setattr(attraction, 'image_url', image_url)

            # Populate image_url for itinerary hotels and attractions
            if package.itinerary_items:
                for item in package.itinerary_items:
                    if item.hotels:
                        for hotel in item.hotels:
                            set_hotel_image_url(hotel)
                    if item.attractions:
                        for attraction in item.attractions:
                            set_attraction_image_url(attraction)
            
            # Populate image_url for package hotels and attractions
            if package.hotels:
                for hotel in package.hotels:
                    set_hotel_image_url(hotel)

            # Populate image_url for price chart hotel options
            if package.price_charts:
                for chart in package.price_charts:
                    if getattr(chart, 'hotel_options', None):
                        for opt in chart.hotel_options:
                            if opt.hotel:
                                set_hotel_image_url(opt.hotel)
            
            if package.attractions:
                for attraction in package.attractions:
                    set_attraction_image_url(attraction)
            
            # Populate cover_image_url for linked blog posts
            if getattr(package, 'blog_posts', None):
                for blog in package.blog_posts:
                    cover_image_url = None
                    if getattr(blog, 'cover_image_id', None):
                        cover_image_url = self._get_cloudflare_image_url(blog.cover_image_id)
                    try:
                        setattr(blog, 'cover_image_url', cover_image_url)
                    except AttributeError:
                        pass
        
        return package
    
    def get_similar_packages(self, db: Session, package_id: int, limit: int = 4) -> List[Package]:
        """
        Retrieve similar packages based on country and holiday types.
        """
        # Get the current package
        current_package = self.get_package(db, package_id)
        if not current_package:
            return []
        
        # Get packages from the same country with similar holiday types
        query = db.query(Package).options(
            joinedload(Package.country),
            # Removed joinedload(Package.holiday_types) - causes circular loading
        ).filter(
            Package.id != package_id,  # Exclude current package
            Package.is_active == True,
            Package.country_id == current_package.country_id  # Same country
        )
        
        # If the current package has holiday types, prioritize packages with matching holiday types
        if current_package.holiday_types:
            holiday_type_ids = [ht.id for ht in current_package.holiday_types]
            query = query.filter(
                Package.holiday_types.any(HolidayType.id.in_(holiday_type_ids))
            )
        
        similar_packages = query.limit(limit).all()
        
        # If we don't have enough similar packages, get more from the same country
        if len(similar_packages) < limit:
            remaining = limit - len(similar_packages)
            additional_packages = db.query(Package).options(
                joinedload(Package.country),
                # Removed joinedload(Package.holiday_types) - causes circular loading
            ).filter(
                Package.id != package_id,
                Package.is_active == True,
                Package.country_id == current_package.country_id,
                Package.id.notin_([p.id for p in similar_packages])
            ).limit(remaining).all()
            
            similar_packages.extend(additional_packages)
        
        return similar_packages
    
    def get_package_details_by_slug(self, db: Session, slug: str) -> Optional[Dict[str, Any]]:
        """
        Get package details with gallery images formatted for frontend.
        """
        package = db.query(Package).options(
            joinedload(Package.media_assets),
            joinedload(Package.country),
            # Removed joinedload(Package.holiday_types) - causes circular loading,
            joinedload(Package.inclusion_items),
            joinedload(Package.exclusion_items),
            joinedload(Package.tags)
        ).filter(Package.slug == slug, Package.is_active == True).first()
        
        if not package:
            return None
            
        # Format gallery images
        gallery_images = []
        cover_image = None
        
        for media in package.media_assets:
            if media.is_active:
                # Generate Cloudflare image URL properly
                if media.storage_key:
                    # Use storage_key (Cloudflare image ID) to construct URL
                    image_url = self._get_cloudflare_image_url(media.storage_key)
                elif media.file_path and media.file_path.startswith('http'):
                    # Already a full URL
                    image_url = media.file_path
                elif media.file_path and not media.file_path.startswith("cloudflare://"):
                    # Assume it's a Cloudflare image ID
                    image_url = self._get_cloudflare_image_url(media.file_path)
                else:
                    # Fallback
                    image_url = media.file_path or ""
                    
                image_data = {
                    "id": media.id,
                    "filename": media.filename,
                    "alt_text": media.alt_text or package.name,
                    "title": media.title,
                    "caption": media.caption,
                    "width": media.width,
                    "height": media.height,
                    "file_path": image_url,
                    "cloudflare_id": media.storage_key or media.file_path if not media.file_path.startswith('http') else None,
                }
                gallery_images.append(image_data)
        
        # Use image_id as cover image, or first gallery image as fallback
        if package.image_id:
            cover_image = self._get_cloudflare_image_url(package.image_id)
        elif gallery_images:
            cover_image = gallery_images[0]["file_path"]
            
        return {
            "id": package.id,
            "name": package.name,
            "summary": package.summary,
            "description": package.description,
            "slug": package.slug,
            "duration_days": package.duration_days,
            "price": float(package.price) if package.price else None,
            "itinerary": package.itinerary,
            "inclusions": package.inclusions,
            "exclusions": package.exclusions,
            "cover_image": cover_image,
            "gallery_images": gallery_images,
            "country": {
                "id": package.country.id,
                "name": package.country.name,
                "slug": package.country.slug,
            } if package.country else None,
            "holiday_types": [
                {
                    "id": ht.id,
                    "name": ht.name,
                    "slug": ht.slug,
                }
                for ht in package.holiday_types
            ],
            "tags": [
                {
                    "id": tag.id,
                    "name": tag.name,
                    "slug": getattr(tag, 'slug', ''),
                    "description": getattr(tag, 'description', None),
                    "category": getattr(tag, 'category', None),
                    "color": getattr(tag, 'color', None),
                    "icon": getattr(tag, 'icon', None),
                    "is_active": getattr(tag, 'is_active', True),
                    "created_at": getattr(tag, 'created_at', None),
                    "updated_at": getattr(tag, 'updated_at', None),
                }
                for tag in package.tags
            ],
            "inclusion_items": [
                {
                    "id": inc.id,
                    "name": inc.name,
                    "description": inc.description,
                    "icon": inc.icon,
                    "category": inc.category
                }
                for inc in package.inclusion_items
            ],
            "exclusion_items": [
                {
                    "id": exc.id,
                    "name": exc.name,
                    "description": exc.description,
                    "icon": exc.icon,
                    "category": exc.category
                }
                for exc in package.exclusion_items
            ],
            "is_active": package.is_active,
            "is_featured": package.is_featured,
            "package_type": getattr(package, 'package_type', 'safari') or 'safari',
            "created_at": package.created_at,
            "updated_at": package.updated_at,
        }
    
    def create_package(self, db: Session, package_create: PackageCreate) -> Package:
        """
        Create a new package.
        """
        slug = create_slug(package_create.name)
        # New packages go to the top of the manual order
        min_order = db.query(func.min(Package.order_index)).scalar()
        db_package = Package(
            order_index=(min_order - 1) if min_order is not None else 0,
            name=package_create.name,
            summary=package_create.summary,
            description=package_create.description,
            country_id=package_create.country_id,
            duration_days=package_create.duration_days,
            price=package_create.price,
            itinerary=package_create.itinerary,
            inclusions=package_create.inclusions,
            exclusions=package_create.exclusions,
            image_id=package_create.image_id,
            is_active=package_create.is_active,
            is_featured=package_create.is_featured,
            is_deal=package_create.is_deal or False,
            package_type=package_create.package_type or "safari",
            faqs=package_create.faqs,
            highlights=package_create.highlights,
            conversion_triggers=package_create.conversion_triggers,
            slug=slug,
        )
        db.add(db_package)
        db.flush()  # Flush to get the ID
        
        # Handle holiday types
        if package_create.holiday_type_ids:
            holiday_types = db.query(HolidayType).filter(HolidayType.id.in_(package_create.holiday_type_ids)).all()
            db_package.holiday_types.extend(holiday_types)
            
        # Handle inclusions
        if package_create.inclusion_ids:
            inclusions = db.query(Inclusion).filter(Inclusion.id.in_(package_create.inclusion_ids)).all()
            db_package.inclusion_items.extend(inclusions)
            
        # Handle exclusions
        if package_create.exclusion_ids:
            exclusions = db.query(Exclusion).filter(Exclusion.id.in_(package_create.exclusion_ids)).all()
            db_package.exclusion_items.extend(exclusions)
            
        # Handle blog posts
        if package_create.blog_post_ids:
            blog_posts = db.query(BlogPost).filter(BlogPost.id.in_(package_create.blog_post_ids)).all()
            db_package.blog_posts.extend(blog_posts)

        # Handle additional countries (multi-destination)
        if package_create.country_ids:
            from app.models.country import Country
            extra_countries = db.query(Country).filter(Country.id.in_(package_create.country_ids)).all()
            db_package.countries.extend(extra_countries)
            
        # Handle tags
        if package_create.tag_ids:
            tags = db.query(Tag).filter(Tag.id.in_(package_create.tag_ids)).all()
            db_package.tags.extend(tags)
        
        db.commit()
        db.refresh(db_package)
        return db_package
    
    def update_package(self, db: Session, package_id: int, package_update: PackageUpdate) -> Optional[Package]:
        """
        Update an existing package.
        """
        db_package = db.query(Package).options(
            selectinload(Package.holiday_types),
            selectinload(Package.inclusion_items),
            selectinload(Package.exclusion_items),
            selectinload(Package.blog_posts),
            selectinload(Package.countries),
            selectinload(Package.tags),
        ).filter(Package.id == package_id).first()
        if not db_package:
            return None
        
        update_data = package_update.model_dump(exclude_unset=True)
        
        # Handle holiday types separately
        if 'holiday_type_ids' in update_data:
            holiday_type_ids = update_data.pop('holiday_type_ids')
            if holiday_type_ids is not None:
                current_ids = {ht.id for ht in db_package.holiday_types}
                new_ids = set(holiday_type_ids)
                
                # Remove ones that correspond to IDs not in the new list
                to_remove = [ht for ht in db_package.holiday_types if ht.id not in new_ids]
                for ht in to_remove:
                    db_package.holiday_types.remove(ht)
                
                # Add ones that are in the new list but not in the current list
                to_add_ids = new_ids - current_ids
                if to_add_ids:
                    holiday_types = db.query(HolidayType).filter(HolidayType.id.in_(to_add_ids)).all()
                    db_package.holiday_types.extend(holiday_types)
                    
        # Handle inclusions separately
        if 'inclusion_ids' in update_data:
            inclusion_ids = update_data.pop('inclusion_ids')
            if inclusion_ids is not None:
                current_ids = {item.id for item in db_package.inclusion_items}
                new_ids = set(inclusion_ids)
                
                to_remove = [item for item in db_package.inclusion_items if item.id not in new_ids]
                for item in to_remove:
                    db_package.inclusion_items.remove(item)
                
                to_add_ids = new_ids - current_ids
                if to_add_ids:
                    inclusions = db.query(Inclusion).filter(Inclusion.id.in_(to_add_ids)).all()
                    db_package.inclusion_items.extend(inclusions)
                    
        # Handle exclusions separately
        if 'exclusion_ids' in update_data:
            exclusion_ids = update_data.pop('exclusion_ids')
            if exclusion_ids is not None:
                current_ids = {item.id for item in db_package.exclusion_items}
                new_ids = set(exclusion_ids)
                
                to_remove = [item for item in db_package.exclusion_items if item.id not in new_ids]
                for item in to_remove:
                    db_package.exclusion_items.remove(item)
                    
                to_add_ids = new_ids - current_ids
                if to_add_ids:
                    exclusions = db.query(Exclusion).filter(Exclusion.id.in_(to_add_ids)).all()
                    db_package.exclusion_items.extend(exclusions)

        # Handle blog posts separately
        if 'blog_post_ids' in update_data:
            blog_post_ids = update_data.pop('blog_post_ids')
            if blog_post_ids is not None:
                current_ids = {blog.id for blog in db_package.blog_posts}
                new_ids = set(blog_post_ids)
                
                to_remove = [blog for blog in db_package.blog_posts if blog.id not in new_ids]
                for blog in to_remove:
                    db_package.blog_posts.remove(blog)
                    
                to_add_ids = new_ids - current_ids
                if to_add_ids:
                    blog_posts = db.query(BlogPost).filter(BlogPost.id.in_(to_add_ids)).all()
                    db_package.blog_posts.extend(blog_posts)

        # Handle additional countries (multi-destination)
        if 'country_ids' in update_data:
            country_ids = update_data.pop('country_ids')
            if country_ids is not None:
                from app.models.country import Country
                current_ids = {c.id for c in db_package.countries}
                new_ids = set(country_ids)

                to_remove = [c for c in db_package.countries if c.id not in new_ids]
                for c in to_remove:
                    db_package.countries.remove(c)

                to_add_ids = new_ids - current_ids
                if to_add_ids:
                    extra_countries = db.query(Country).filter(Country.id.in_(to_add_ids)).all()
                    db_package.countries.extend(extra_countries)
                    
        # Handle tags separately
        if 'tag_ids' in update_data:
            tag_ids = update_data.pop('tag_ids')
            if tag_ids is not None:
                current_ids = {t.id for t in db_package.tags}
                new_ids = set(tag_ids)

                to_remove = [t for t in db_package.tags if t.id not in new_ids]
                for t in to_remove:
                    db_package.tags.remove(t)

                to_add_ids = new_ids - current_ids
                if to_add_ids:
                    tags = db.query(Tag).filter(Tag.id.in_(to_add_ids)).all()
                    db_package.tags.extend(tags)
        
        # Safely update slug if name changed
        update_data = update_slug_if_name_changed(
            update_data, db, Package, db_package.slug, package_id
        )
        
        for key, value in update_data.items():
            setattr(db_package, key, value)
        
        db.commit()
        db.refresh(db_package)
        return db_package

    def patch_package(self, db: Session, package_id: int, package_update: PackageUpdate) -> Optional[Package]:
        """
        Partially update an existing package.
        """
        return self.update_package(db, package_id, package_update)
    
    def delete_package(self, db: Session, package_id: int) -> bool:
        """
        Soft delete a package by setting is_active to False.
        """
        db_package = db.query(Package).filter(Package.id == package_id).first()
        if not db_package:
            return False
        
        db_package.is_active = False
        db.commit()
        return True
    
    def publish_package(self, db: Session, package_id: int) -> Optional[Package]:
        """
        Publish a package by setting published_at to the current time and is_published to True.
        """
        db_package = db.query(Package).filter(Package.id == package_id).first()
        if not db_package:
            return None
        
        db_package.published_at = datetime.utcnow()
        db_package.is_published = True
        db.commit()
        db.refresh(db_package)
        return db_package
    
    def unpublish_package(self, db: Session, package_id: int) -> Optional[Package]:
        """
        Unpublish a package by setting published_at to None and is_published to False.
        """
        db_package = db.query(Package).filter(Package.id == package_id).first()
        if not db_package:
            return None
        
        db_package.published_at = None
        db_package.is_published = False
        db.commit()
        db.refresh(db_package)
        return db_package
    
    def add_holiday_type(self, db: Session, package_id: int, holiday_type_id: int) -> Optional[Package]:
        """
        Add a holiday type to a package.
        """
        from app.models.holiday_type import HolidayType
        
        db_package = db.query(Package).filter(Package.id == package_id).first()
        db_holiday_type = db.query(HolidayType).filter(HolidayType.id == holiday_type_id).first()
        
        if not db_package or not db_holiday_type:
            return None
        
        db_package.holiday_types.append(db_holiday_type)
        db.commit()
        db.refresh(db_package)
        return db_package
    
    def remove_holiday_type(self, db: Session, package_id: int, holiday_type_id: int) -> Optional[Package]:
        """
        Remove a holiday type from a package.
        """
        from app.models.holiday_type import HolidayType
        
        db_package = db.query(Package).filter(Package.id == package_id).first()
        db_holiday_type = db.query(HolidayType).filter(HolidayType.id == holiday_type_id).first()
        
        if not db_package or not db_holiday_type:
            return None
        
        if db_holiday_type in db_package.holiday_types:
            db_package.holiday_types.remove(db_holiday_type)
            db.commit()
            db.refresh(db_package)
        
        return db_package
    
    def set_cover_image(self, db: Session, package_id: int, image_id: str) -> Optional[Package]:
        """
        Set the cover image for a package.
        """
        import logging
        logger = logging.getLogger(__name__)

        logger.info(f"Setting cover image for package {package_id} with image_id {image_id} (type: {type(image_id)})")

        db_package = db.query(Package).filter(Package.id == package_id).first()
        if not db_package:
            logger.error(f"Package with ID {package_id} not found")
            return None

        # Convert image_id to string if it's not already
        if image_id is not None and not isinstance(image_id, str):
            image_id = str(image_id)
            logger.info(f"Converted image_id to string: {image_id}")

        # Check if image_id is a number (internal media ID) or a Cloudflare key
        final_image_id = image_id
        if image_id and image_id.isdigit():
            # It's an internal media ID, look up the storage_key
            media_asset = db.query(MediaAsset).filter(MediaAsset.id == int(image_id)).first()
            if media_asset and media_asset.storage_key:
                final_image_id = media_asset.storage_key
                logger.info(f"Found Cloudflare key {final_image_id} for media ID {image_id}")
            else:
                logger.warning(f"No storage_key found for media ID {image_id}")

        # Update the package's image_id with the Cloudflare key
        db_package.image_id = final_image_id
        logger.info(f"Updated package {package_id} with image_id {final_image_id}")

        # Commit the changes
        db.commit()
        db.refresh(db_package)
        logger.info(f"Changes committed. Package now has image_id: {db_package.image_id}")

        return db_package
    
    def add_media_to_package(self, db: Session, package_id: int, media_id: int) -> Optional[Package]:
        """
        Add a media asset to a package's gallery.
        """
        db_package = db.query(Package).filter(Package.id == package_id).first()
        db_media = db.query(MediaAsset).filter(MediaAsset.id == media_id).first()
        
        if not db_package or not db_media:
            return None
        
        if db_media not in db_package.media_assets:
            db_package.media_assets.append(db_media)
            db.commit()
            db.refresh(db_package)
        
        return db_package
    
    def remove_media_from_package(self, db: Session, package_id: int, media_id: int) -> Optional[Package]:
        """
        Remove a media asset from a package's gallery.
        """
        db_package = db.query(Package).filter(Package.id == package_id).first()
        db_media = db.query(MediaAsset).filter(MediaAsset.id == media_id).first()
        
        if not db_package or not db_media:
            return None
        
        if db_media in db_package.media_assets:
            db_package.media_assets.remove(db_media)
            db.commit()
            db.refresh(db_package)
        
        return db_package

    def add_inclusion(self, db: Session, package_id: int, inclusion_id: int) -> Optional[Package]:
        """
        Add an inclusion to a package.
        """
        db_package = db.query(Package).filter(Package.id == package_id).first()
        db_inclusion = db.query(Inclusion).filter(Inclusion.id == inclusion_id).first()
        
        if not db_package or not db_inclusion:
            return None
        
        if db_inclusion not in db_package.inclusion_items:
            db_package.inclusion_items.append(db_inclusion)
            db.commit()
            db.refresh(db_package)
        
        return db_package
    
    def remove_inclusion(self, db: Session, package_id: int, inclusion_id: int) -> Optional[Package]:
        """
        Remove an inclusion from a package.
        """
        db_package = db.query(Package).filter(Package.id == package_id).first()
        db_inclusion = db.query(Inclusion).filter(Inclusion.id == inclusion_id).first()
        
        if not db_package or not db_inclusion:
            return None
        
        if db_inclusion in db_package.inclusion_items:
            db_package.inclusion_items.remove(db_inclusion)
            db.commit()
            db.refresh(db_package)
        
        return db_package
    
    def add_exclusion(self, db: Session, package_id: int, exclusion_id: int) -> Optional[Package]:
        """
        Add an exclusion to a package.
        """
        db_package = db.query(Package).filter(Package.id == package_id).first()
        db_exclusion = db.query(Exclusion).filter(Exclusion.id == exclusion_id).first()
        
        if not db_package or not db_exclusion:
            return None
        
        if db_exclusion not in db_package.exclusion_items:
            db_package.exclusion_items.append(db_exclusion)
            db.commit()
            db.refresh(db_package)
        
        return db_package
    
    def remove_exclusion(self, db: Session, package_id: int, exclusion_id: int) -> Optional[Package]:
        """
        Remove an exclusion from a package.
        """
        db_package = db.query(Package).filter(Package.id == package_id).first()
        db_exclusion = db.query(Exclusion).filter(Exclusion.id == exclusion_id).first()
        
        if not db_package or not db_exclusion:
            return None
        
        if db_exclusion in db_package.exclusion_items:
            db_package.exclusion_items.remove(db_exclusion)
            db.commit()
            db.refresh(db_package)
        
        return db_package
    
    def update_package_faqs(self, db: Session, package_id: int, faqs: List[Dict[str, str]]) -> Optional[Package]:
        """
        Update only the FAQs for a package.
        """
        db_package = db.query(Package).filter(Package.id == package_id).first()
        if not db_package:
            return None
        
        db_package.faqs = faqs
        db.commit()
        db.refresh(db_package)
        return db_package

package_service = PackageService()
