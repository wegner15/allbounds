from typing import Any, List, Optional
from pydantic import BaseModel

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.redis_cache import cache_endpoint, invalidate_cache_pattern
from app.models.user import User
from app.schemas.attraction import (
    AttractionResponse,
    AttractionCreate,
    AttractionUpdate,
    AttractionWithCountryResponse,
    AttractionWithRelationshipsResponse,
    SimplifiedHotelResponse,
    PaginatedAttractionResponse,
)
from app.schemas.package import PackageWithCountryResponse
from app.schemas.group_trip import GroupTripWithCountryResponse
from app.schemas.activity import ActivityResponse
from app.services.attraction import attraction_service
from app.services.indexnow import is_entity_public, notify_entity_change
from app.auth.dependencies import get_current_user, has_permission

class SetCoverImageRequest(BaseModel):
    image_id: str


class ReorderItem(BaseModel):
    id: int
    order_index: int


class ReorderRequest(BaseModel):
    orders: List[ReorderItem]


router = APIRouter()


# NOTE: must be declared before the "/{attraction_id}" routes.
@router.patch("/reorder", status_code=status.HTTP_200_OK)
def reorder_attractions(
    *,
    request: ReorderRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Bulk-update the manual display order of attractions.
    """
    if not attraction_service.reorder_attractions(db, [item.dict() for item in request.orders]):
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to reorder attractions")
    invalidate_cache_pattern("cache:*")
    return {"message": "Attractions reordered successfully"}


@router.get("/paginated", response_model=PaginatedAttractionResponse)
def get_paginated_attractions(
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=100, description="Items per page"),
    search: Optional[str] = Query(None, description="Search term"),
    country_id: Optional[int] = Query(None, description="Filter by country ID"),
    category: Optional[str] = Query(None, description="Filter by category"),
    tag: Optional[str] = Query(None, description="Filter by tag slug"),
    include_inactive: bool = Query(True, description="Include inactive attractions"),
    order_by: str = Query("order_index", description="Field to order by (order_index = manual order)"),
    order: str = Query("asc", description="Order direction (asc/desc); ignored for order_index"),
) -> Any:
    """
    Retrieve paginated list of attractions for admin list view.
    """
    import math
    items, total = attraction_service.get_paginated_attractions(
        db=db,
        page=page,
        limit=limit,
        search=search,
        country_id=country_id,
        category=category,
        tag=tag,
        include_inactive=include_inactive,
        order_by=order_by,
        order=order,
    )
    pages = math.ceil(total / limit) if limit > 0 else 0

    return {
        "items": [AttractionResponse.from_orm(item) for item in items],
        "total": total,
        "page": page,
        "size": limit,
        "pages": pages,
    }

@router.get("/", response_model=List[AttractionResponse])
@router.get("", response_model=List[AttractionResponse])  # Explicit route without trailing slash
def get_attractions(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = Query(None, description="Full-text search over attraction name, summary, description, city, address"),
    country: Optional[str] = Query(None, description="Filter by country slug or name"),
    category: Optional[str] = Query(None, description="Filter by attraction category"),
    tag: Optional[str] = Query(None, description="Filter by tag slug"),
    country_id: int = Query(None, description="Filter by country ID"),
    featured: Optional[bool] = Query(None, description="Filter by featured status"),
) -> Any:
    """
    Retrieve all attractions optionally filtered by search, country, category, and featured status.
    """
    if country_id:
        attractions = attraction_service.get_attractions_by_country(db, country_id=country_id, skip=skip, limit=limit)
    else:
        attractions = attraction_service.get_attractions(
            db,
            skip=skip,
            limit=limit,
            search=search,
            country=country,
            category=category,
            tag=tag,
            featured=featured,
        )
    # CRITICAL: Serialize to Pydantic to prevent lazy-loading
    return [AttractionResponse.from_orm(attraction) for attraction in attractions]

@router.get("/featured", response_model=List[AttractionResponse])
def get_featured_attractions(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
    country: Optional[str] = Query(None, description="Filter by country slug or name"),
    tag: Optional[str] = Query(None, description="Filter by tag slug"),
) -> Any:
    """
    Retrieve featured attractions, optionally filtered by country.
    """
    attractions = attraction_service.get_attractions(
        db,
        skip=skip,
        limit=limit,
        country=country,
        tag=tag,
        featured=True,
    )
    return [AttractionResponse.from_orm(attraction) for attraction in attractions]

@router.get("/country/{country_id}", response_model=List[AttractionResponse])
def get_attractions_by_country(
    country_id: int,
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
) -> Any:
    """
    Retrieve attractions by country ID.
    """
    attractions = attraction_service.get_attractions_by_country(db, country_id=country_id, skip=skip, limit=limit)
    # CRITICAL: Serialize to Pydantic to prevent lazy-loading
    return [AttractionResponse.from_orm(attraction) for attraction in attractions]

@router.get("/{attraction_id}", response_model=AttractionWithCountryResponse)
def get_attraction(
    attraction_id: int,
    db: Session = Depends(get_db),
) -> Any:
    """
    Retrieve a specific attraction by ID.
    """
    attraction = attraction_service.get_attraction(db, attraction_id=attraction_id)
    if attraction is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction not found")
    
    # Add gallery images from media service
    from app.services.media import media_service
    gallery_images = media_service.get_media_assets_by_entity(db, entity_type="attraction", entity_id=attraction.id)
    
    # Create gallery images list
    gallery_images_list = []
    for media_asset in gallery_images:
        # Generate proper image URL
        image_url = media_service.get_presigned_url(db, media_asset.id)
        if not image_url and media_asset.file_path.startswith("cloudflare://"):
            from app.core.cloudflare_config import cloudflare_settings
            image_url = f"{cloudflare_settings.delivery_url}/{media_asset.storage_key}/medium"
        elif not image_url:
            image_url = media_asset.file_path
            
        gallery_images_list.append({
            'id': media_asset.id,
            'file_path': image_url,
            'alt_text': media_asset.alt_text,
            'caption': media_asset.caption
        })
    
    # Add gallery_images to the attraction object
    attraction.gallery_images = gallery_images_list
    
    return attraction

@router.get("/slug/{slug}", response_model=AttractionWithCountryResponse)
def get_attraction_by_slug(
    slug: str,
    db: Session = Depends(get_db),
) -> Any:
    """
    Retrieve a specific attraction by slug.
    """
    attraction = attraction_service.get_attraction_by_slug(db, slug=slug)
    if attraction is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction not found")
    
    # Add gallery images from media service
    from app.services.media import media_service
    gallery_images = media_service.get_media_assets_by_entity(db, entity_type="attraction", entity_id=attraction.id)
    
    # Create gallery images list
    gallery_images_list = []
    for media_asset in gallery_images:
        # Generate proper image URL
        image_url = media_service.get_presigned_url(db, media_asset.id)
        if not image_url and media_asset.file_path.startswith("cloudflare://"):
            from app.core.cloudflare_config import cloudflare_settings
            image_url = f"{cloudflare_settings.delivery_url}/{media_asset.storage_key}/medium"
        elif not image_url:
            image_url = media_asset.file_path
            
        gallery_images_list.append({
            'id': media_asset.id,
            'file_path': image_url,
            'alt_text': media_asset.alt_text,
            'caption': media_asset.caption
        })
    
    # Add gallery_images to the attraction object
    attraction.gallery_images = gallery_images_list
    
    return attraction

@router.post("/", response_model=AttractionResponse)
def create_attraction(
    *,
    db: Session = Depends(get_db),
    attraction_in: AttractionCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(has_permission("content:create")),
) -> Any:
    """
    Create new attraction.
    """
    attraction = attraction_service.create_attraction(db, attraction_in)
    notify_entity_change(background_tasks, "attraction", attraction, db=db)
    return attraction

@router.put("/{attraction_id}", response_model=AttractionResponse)
@router.patch("/{attraction_id}", response_model=AttractionResponse)
def update_attraction(
    *,
    db: Session = Depends(get_db),
    attraction_id: int,
    attraction_in: AttractionUpdate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Update an attraction.
    """
    attraction = attraction_service.get_attraction(db, attraction_id=attraction_id)
    if attraction is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction not found")
    was_public = is_entity_public(attraction)
    attraction = attraction_service.update_attraction(db, attraction_id=attraction_id, attraction_update=attraction_in)
    notify_entity_change(background_tasks, "attraction", attraction, db=db, force=was_public)
    return attraction

@router.post("/{attraction_id}/cover-image", response_model=AttractionResponse)
def set_attraction_cover_image(
    *,
    db: Session = Depends(get_db),
    attraction_id: int,
    request: SetCoverImageRequest,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Set the cover image for an attraction.
    """
    attraction = attraction_service.get_attraction(db, attraction_id=attraction_id)
    if attraction is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction not found")
    
    updated_attraction = attraction_service.set_cover_image(db, attraction_id=attraction_id, image_id=request.image_id)
    return updated_attraction

@router.delete("/{attraction_id}", response_model=AttractionResponse)
def delete_attraction(
    *,
    db: Session = Depends(get_db),
    attraction_id: int,
    current_user: User = Depends(has_permission("content:delete")),
) -> Any:
    """
    Delete an attraction.
    """
    attraction = attraction_service.get_attraction(db, attraction_id=attraction_id)
    if attraction is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction not found")
    attraction_service.delete_attraction(db, attraction_id=attraction_id)
    return attraction

@router.get("/{attraction_id}/relationships", response_model=AttractionWithRelationshipsResponse)
def get_attraction_with_relationships(
    attraction_id: int,
    db: Session = Depends(get_db),
) -> Any:
    """
    Retrieve a specific attraction with its package and group trip relationships.
    """
    attraction = attraction_service.get_attraction(db, attraction_id=attraction_id)
    if attraction is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction not found")
    
    # Convert relationships to IDs for the response (ordered by order_index)
    def _order_key(item: Any) -> tuple:
        created_ts = item.created_at.timestamp() if getattr(item, "created_at", None) else 0
        return (getattr(item, "order_index", 0) or 0, -created_ts, -getattr(item, "id", 0))

    response = AttractionWithRelationshipsResponse.from_orm(attraction)
    response.package_ids = [package.id for package in sorted(attraction.packages, key=_order_key)]
    response.group_trip_ids = [group_trip.id for group_trip in sorted(attraction.group_trips, key=_order_key)]
    response.activity_ids = [activity.id for activity in sorted(attraction.activities, key=_order_key)]
    response.hotel_ids = [hotel.id for hotel in sorted(attraction.hotels, key=_order_key)]
    
    return response

@router.post("/{attraction_id}/packages/{package_id}", response_model=dict)
def assign_package_to_attraction(
    *,
    db: Session = Depends(get_db),
    attraction_id: int,
    package_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Assign a package to an attraction.
    """
    success = attraction_service.assign_package(db, attraction_id=attraction_id, package_id=package_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction or package not found")
    return {"status": "success", "message": f"Package {package_id} assigned to attraction {attraction_id}"}

@router.delete("/{attraction_id}/packages/{package_id}", response_model=dict)
def remove_package_from_attraction(
    *,
    db: Session = Depends(get_db),
    attraction_id: int,
    package_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Remove a package from an attraction.
    """
    success = attraction_service.remove_package(db, attraction_id=attraction_id, package_id=package_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction, package, or relationship not found")
    return {"status": "success", "message": f"Package {package_id} removed from attraction {attraction_id}"}

@router.post("/{attraction_id}/group-trips/{group_trip_id}", response_model=dict)
def assign_group_trip_to_attraction(
    *,
    db: Session = Depends(get_db),
    attraction_id: int,
    group_trip_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Assign a group trip to an attraction.
    """
    success = attraction_service.assign_group_trip(db, attraction_id=attraction_id, group_trip_id=group_trip_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction or group trip not found")
    return {"status": "success", "message": f"Group trip {group_trip_id} assigned to attraction {attraction_id}"}

@router.delete("/{attraction_id}/group-trips/{group_trip_id}", response_model=dict)
def remove_group_trip_from_attraction(
    *,
    db: Session = Depends(get_db),
    attraction_id: int,
    group_trip_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Remove a group trip from an attraction.
    """
    success = attraction_service.remove_group_trip(db, attraction_id=attraction_id, group_trip_id=group_trip_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction, group trip, or relationship not found")
    return {"status": "success", "message": f"Group trip {group_trip_id} removed from attraction {attraction_id}"}

@router.post("/{attraction_id}/activities/{activity_id}", response_model=dict)
def assign_activity_to_attraction(
    *,
    db: Session = Depends(get_db),
    attraction_id: int,
    activity_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Assign an activity to an attraction.
    """
    success = attraction_service.assign_activity(db, attraction_id=attraction_id, activity_id=activity_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction or activity not found")
    return {"status": "success", "message": f"Activity {activity_id} assigned to attraction {attraction_id}"}


@router.delete("/{attraction_id}/activities/{activity_id}", response_model=dict)
def remove_activity_from_attraction(
    *,
    db: Session = Depends(get_db),
    attraction_id: int,
    activity_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Remove an activity from an attraction.
    """
    success = attraction_service.remove_activity(db, attraction_id=attraction_id, activity_id=activity_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction, activity, or relationship not found")
    return {"status": "success", "message": f"Activity {activity_id} removed from attraction {attraction_id}"}

@router.post("/{attraction_id}/hotels/{hotel_id}", response_model=dict)
def assign_hotel_to_attraction(
    *,
    db: Session = Depends(get_db),
    attraction_id: int,
    hotel_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Assign a hotel to an attraction.
    """
    success = attraction_service.assign_hotel(db, attraction_id=attraction_id, hotel_id=hotel_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction or hotel not found")
    return {"status": "success", "message": f"Hotel {hotel_id} assigned to attraction {attraction_id}"}

@router.delete("/{attraction_id}/hotels/{hotel_id}", response_model=dict)
def remove_hotel_from_attraction(
    *,
    db: Session = Depends(get_db),
    attraction_id: int,
    hotel_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Remove a hotel from an attraction.
    """
    success = attraction_service.remove_hotel(db, attraction_id=attraction_id, hotel_id=hotel_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction, hotel, or relationship not found")
    return {"status": "success", "message": f"Hotel {hotel_id} removed from attraction {attraction_id}"}

@router.get("/{attraction_id}/trips", response_model=dict)
def get_trips_by_attraction(
    attraction_id: int,
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
) -> Any:
    """
    Get all packages and group trips that include this attraction.
    """
    attraction = attraction_service.get_attraction(db, attraction_id=attraction_id)
    if attraction is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction not found")
    
    # Add gallery images from media service
    from app.services.media import media_service
    gallery_images = media_service.get_media_assets_by_entity(db, entity_type="attraction", entity_id=attraction.id)
    
    # Create gallery images list
    gallery_images_list = []
    for media_asset in gallery_images:
        # Generate proper image URL
        image_url = media_service.get_presigned_url(db, media_asset.id)
        if not image_url and media_asset.file_path.startswith("cloudflare://"):
            from app.core.cloudflare_config import cloudflare_settings
            image_url = f"{cloudflare_settings.delivery_url}/{media_asset.storage_key}/medium"
        elif not image_url:
            image_url = media_asset.file_path
            
        gallery_images_list.append({
            'id': media_asset.id,
            'file_path': image_url,
            'alt_text': media_asset.alt_text,
            'caption': media_asset.caption
        })
    
    # Add gallery_images to the attraction object
    attraction.gallery_images = gallery_images_list
    
    def _order_key(item: Any) -> tuple:
        created_ts = item.created_at.timestamp() if getattr(item, "created_at", None) else 0
        return (getattr(item, "order_index", 0) or 0, -created_ts, -getattr(item, "id", 0))

    sorted_packages = sorted(attraction.packages, key=_order_key)
    sorted_group_trips = sorted(attraction.group_trips, key=_order_key)
    sorted_activities = sorted(attraction.activities, key=_order_key)
    sorted_hotels = sorted(attraction.hotels, key=_order_key)

    # Get packages that include this attraction
    packages = [PackageWithCountryResponse.from_orm(package) for package in sorted_packages[skip:skip+limit]]
    
    # Get group trips that include this attraction  
    group_trips = [GroupTripWithCountryResponse.from_orm(group_trip) for group_trip in sorted_group_trips[skip:skip+limit]]
    
    # Get activities associated with this attraction
    activities = [ActivityResponse.from_orm(activity) for activity in sorted_activities]
    
    # Get hotels associated with this attraction
    hotels = [SimplifiedHotelResponse.model_validate(hotel) for hotel in sorted_hotels]
    
    return {
        "attraction": AttractionWithCountryResponse.from_orm(attraction),
        "packages": packages,
        "group_trips": group_trips,
        "activities": activities,
        "hotels": hotels,
        "total_packages": len(attraction.packages),
        "total_group_trips": len(attraction.group_trips)
    }

@router.get("/slug/{slug}/trips", response_model=dict)
def get_trips_by_attraction_slug(
    slug: str,
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
) -> Any:
    """
    Get all packages and group trips that include this attraction by slug.
    """
    attraction = attraction_service.get_attraction_by_slug(db, slug=slug)
    if attraction is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction not found")
    
    # Add gallery images from media service
    from app.services.media import media_service
    gallery_images = media_service.get_media_assets_by_entity(db, entity_type="attraction", entity_id=attraction.id)
    
    # Create gallery images list
    gallery_images_list = []
    for media_asset in gallery_images:
        # Generate proper image URL
        image_url = media_service.get_presigned_url(db, media_asset.id)
        if not image_url and media_asset.file_path.startswith("cloudflare://"):
            from app.core.cloudflare_config import cloudflare_settings
            image_url = f"{cloudflare_settings.delivery_url}/{media_asset.storage_key}/medium"
        elif not image_url:
            image_url = media_asset.file_path
            
        gallery_images_list.append({
            'id': media_asset.id,
            'file_path': image_url,
            'alt_text': media_asset.alt_text,
            'caption': media_asset.caption
        })
    
    # Add gallery_images to the attraction object
    attraction.gallery_images = gallery_images_list

    def _order_key(item: Any) -> tuple:
        created_ts = item.created_at.timestamp() if getattr(item, "created_at", None) else 0
        return (getattr(item, "order_index", 0) or 0, -created_ts, -getattr(item, "id", 0))

    sorted_packages = sorted(attraction.packages, key=_order_key)
    sorted_group_trips = sorted(attraction.group_trips, key=_order_key)
    sorted_activities = sorted(attraction.activities, key=_order_key)
    sorted_hotels = sorted(attraction.hotels, key=_order_key)
    
    # Get packages that include this attraction
    packages = [PackageWithCountryResponse.from_orm(package) for package in sorted_packages[skip:skip+limit]]
    
    # Get group trips that include this attraction  
    group_trips = [GroupTripWithCountryResponse.from_orm(group_trip) for group_trip in sorted_group_trips[skip:skip+limit]]
    
    # Get activities associated with this attraction
    activities = [ActivityResponse.from_orm(activity) for activity in sorted_activities]
    
    # Get hotels associated with this attraction
    hotels = [SimplifiedHotelResponse.model_validate(hotel) for hotel in sorted_hotels]
    
    return {
        "attraction": AttractionWithCountryResponse.from_orm(attraction),
        "packages": packages,
        "group_trips": group_trips,
        "activities": activities,
        "hotels": hotels,
        "total_packages": len(attraction.packages),
        "total_group_trips": len(attraction.group_trips)
    }
