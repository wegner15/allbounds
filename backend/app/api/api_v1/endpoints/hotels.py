from typing import Any, List

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload

from app.db.database import get_db
from app.core.redis_cache import cache_endpoint, invalidate_cache_pattern
from app.models.hotel import Hotel
from app.models.user import User
from app.schemas.hotel import (
    HotelResponse,
    HotelCreate,
    HotelUpdate,
    HotelWithCountryResponse,
    HotelWithRelationshipsResponse,
    PaginatedHotelResponse,
)
from app.services.hotel import hotel_service
from app.services.indexnow import is_entity_public, notify_entity_change
from app.auth.dependencies import get_current_user, has_permission
from pydantic import BaseModel

router = APIRouter()


class SetCoverImageRequest(BaseModel):
    image_id: str


class ReorderItem(BaseModel):
    id: int
    order_index: int


class ReorderRequest(BaseModel):
    orders: List[ReorderItem]


# NOTE: must be declared before the "/{hotel_id}" routes.
@router.patch("/reorder", status_code=status.HTTP_200_OK)
def reorder_hotels(
    *,
    request: ReorderRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Bulk-update the manual display order of hotels.
    """
    if not hotel_service.reorder_hotels(db, [item.dict() for item in request.orders]):
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to reorder hotels")
    invalidate_cache_pattern("cache:*")
    return {"message": "Hotels reordered successfully"}


@router.get("/paginated", response_model=PaginatedHotelResponse)
def get_paginated_hotels(
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=100, description="Items per page"),
    search: str = Query(None, description="Search term for hotel name, city, address, or country"),
    country_id: int = Query(None, description="Filter by country ID"),
    tag: str = Query(None, description="Filter by tag slug"),
    include_inactive: bool = Query(True, description="Include inactive hotels"),
    order_by: str = Query("order_index", description="Field to order by (order_index = manual order)"),
    order: str = Query("asc", description="Order direction (asc/desc); ignored for order_index"),
) -> Any:
    """
    Retrieve paginated list of hotels optimized for admin list view.
    """
    import math
    items, total = hotel_service.get_paginated_hotels(
        db=db,
        page=page,
        limit=limit,
        search=search,
        country_id=country_id,
        tag=tag,
        include_inactive=include_inactive,
        order_by=order_by,
        order=order,
    )
    pages = math.ceil(total / limit) if limit > 0 else 0

    return {
        "items": [HotelWithCountryResponse(**hotel) for hotel in items],
        "total": total,
        "page": page,
        "size": limit,
        "pages": pages,
    }

@router.get("/")
@router.get("")  # Explicit route without trailing slash
def get_hotels(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
    recommended: bool = Query(None, description="Filter for recommended hotels"),
    featured: bool = Query(None, description="Filter for featured hotels"),
    country: str = Query(None, description="Filter by country name"),
    country_id: int = Query(None, description="Filter by country ID"),
    tag: str = Query(None, description="Filter by tag slug"),
) -> Any:
    """
    Retrieve all hotels with optional filtering.
    """
    if featured is not None and featured:
        hotels = hotel_service.get_featured_hotels(db, skip=skip, limit=limit, country=country, tag=tag)
    elif country_id:
        hotels = hotel_service.get_hotels_by_country(db, country_id=country_id, skip=skip, limit=limit)
    else:
        hotels = hotel_service.get_hotels(db, skip=skip, limit=limit, recommended=recommended, country=country, tag=tag)
    # CRITICAL: Serialize to Pydantic to prevent lazy-loading
    return [HotelWithCountryResponse(**hotel) for hotel in hotels]

@router.get("/featured")
def get_featured_hotels(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
    country: str = Query(None, description="Filter featured hotels by country name"),
    tag: str = Query(None, description="Filter featured hotels by tag slug"),
) -> Any:
    """
    Retrieve featured hotels with cover images, optionally filtered by country.
    """
    hotels = hotel_service.get_featured_hotels(db, skip=skip, limit=limit, country=country, tag=tag)
    # CRITICAL: Serialize to Pydantic to prevent lazy-loading
    return [HotelWithCountryResponse(**hotel) for hotel in hotels]

@router.get("/country/{country_id}")
def get_hotels_by_country(
    country_id: int,
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
) -> Any:
    """
    Retrieve hotels by country ID with cover images.
    """
    hotels = hotel_service.get_hotels_by_country(db, country_id=country_id, skip=skip, limit=limit)
    # CRITICAL: Serialize to Pydantic to prevent lazy-loading
    return [HotelWithCountryResponse(**hotel) for hotel in hotels]

@router.get("/{hotel_id}", response_model=HotelWithCountryResponse)
def get_hotel(
    hotel_id: int,
    db: Session = Depends(get_db),
) -> Any:
    """
    Retrieve a specific hotel by ID.
    """
    hotel = hotel_service.get_hotel(db, hotel_id=hotel_id)
    if hotel is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotel not found")
    return hotel

@router.get("/slug/{slug}", response_model=HotelWithCountryResponse)
def get_hotel_by_slug(
    slug: str,
    db: Session = Depends(get_db),
) -> Any:
    """
    Retrieve a specific hotel by slug.
    """
    hotel = hotel_service.get_hotel_by_slug(db, slug=slug)
    if hotel is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotel not found")
    return hotel

@router.get("/details/{slug}")
def get_hotel_details_by_slug(
    slug: str,
    db: Session = Depends(get_db),
) -> Any:
    """
    Retrieve hotel details with gallery images by slug.
    """
    hotel_details = hotel_service.get_hotel_details_by_slug(db, slug=slug)
    if hotel_details is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotel not found")
    return hotel_details

@router.post("/", response_model=HotelResponse)
def create_hotel(
    *,
    db: Session = Depends(get_db),
    hotel_in: HotelCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(has_permission("content:create")),
) -> Any:
    """
    Create new hotel.
    """
    hotel = hotel_service.create_hotel(db, hotel_in)
    notify_entity_change(background_tasks, "hotel", hotel, db=db)
    return hotel

@router.put("/{hotel_id}", response_model=HotelResponse)
def update_hotel(
    *,
    db: Session = Depends(get_db),
    hotel_id: int,
    hotel_in: HotelUpdate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Update a hotel.
    """
    hotel = hotel_service.get_hotel(db, hotel_id=hotel_id)
    if hotel is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotel not found")
    was_public = is_entity_public(hotel)
    hotel = hotel_service.update_hotel(db, hotel_id=hotel_id, hotel_update=hotel_in)
    notify_entity_change(background_tasks, "hotel", hotel, db=db, force=was_public)
    return hotel

@router.delete("/{hotel_id}", response_model=HotelResponse)
def delete_hotel(
    *,
    db: Session = Depends(get_db),
    hotel_id: int,
    current_user: User = Depends(has_permission("content:delete")),
) -> Any:
    """
    Delete a hotel.
    """
    hotel = hotel_service.get_hotel(db, hotel_id=hotel_id)
    if hotel is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotel not found")
    hotel_service.delete_hotel(db, hotel_id=hotel_id)
    return hotel

@router.get("/{hotel_id}/relationships", response_model=HotelWithRelationshipsResponse)
def get_hotel_with_relationships(
    hotel_id: int,
    db: Session = Depends(get_db),
) -> Any:
    """
    Retrieve a specific hotel with its package and group trip relationships.
    """
    hotel = hotel_service.get_hotel(db, hotel_id=hotel_id)
    if hotel is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotel not found")
    
    # Use model_validate with from_attributes=True for Pydantic v2 ORM serialization
    response = HotelWithRelationshipsResponse.model_validate(hotel, from_attributes=True)

    # Explicitly load packages and group_trips using joinedload since Hotel.packages
    # and Hotel.group_trips use lazy='noload' to prevent circular loading
    hotel_with_rels = db.query(Hotel).options(
        joinedload(Hotel.packages),
        joinedload(Hotel.group_trips),
    ).filter(Hotel.id == hotel_id).first()

    def _order_key(item: Any) -> tuple:
        created_ts = item.created_at.timestamp() if getattr(item, "created_at", None) else 0
        return (getattr(item, "order_index", 0) or 0, -created_ts, -getattr(item, "id", 0))

    response.package_ids = [p.id for p in sorted(hotel_with_rels.packages, key=_order_key)] if hotel_with_rels else []
    response.group_trip_ids = [gt.id for gt in sorted(hotel_with_rels.group_trips, key=_order_key)] if hotel_with_rels else []

    return response

@router.post("/{hotel_id}/packages/{package_id}", response_model=dict)
def assign_package_to_hotel(
    *,
    db: Session = Depends(get_db),
    hotel_id: int,
    package_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Assign a package to a hotel.
    """
    success = hotel_service.assign_package(db, hotel_id=hotel_id, package_id=package_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotel or package not found")
    return {"status": "success", "message": f"Package {package_id} assigned to hotel {hotel_id}"}

@router.delete("/{hotel_id}/packages/{package_id}", response_model=dict)
def remove_package_from_hotel(
    *,
    db: Session = Depends(get_db),
    hotel_id: int,
    package_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Remove a package from a hotel.
    """
    success = hotel_service.remove_package(db, hotel_id=hotel_id, package_id=package_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotel, package, or relationship not found")
    return {"status": "success", "message": f"Package {package_id} removed from hotel {hotel_id}"}

@router.post("/{hotel_id}/group-trips/{group_trip_id}", response_model=dict)
def assign_group_trip_to_hotel(
    *,
    db: Session = Depends(get_db),
    hotel_id: int,
    group_trip_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Assign a group trip to a hotel.
    """
    success = hotel_service.assign_group_trip(db, hotel_id=hotel_id, group_trip_id=group_trip_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotel or group trip not found")
    return {"status": "success", "message": f"Group trip {group_trip_id} assigned to hotel {hotel_id}"}

@router.delete("/{hotel_id}/group-trips/{group_trip_id}", response_model=dict)
def remove_group_trip_from_hotel(
    *,
    db: Session = Depends(get_db),
    hotel_id: int,
    group_trip_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Remove a group trip from a hotel.
    """
    success = hotel_service.remove_group_trip(db, hotel_id=hotel_id, group_trip_id=group_trip_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotel, group trip, or relationship not found")
    return {"status": "success", "message": f"Group trip {group_trip_id} removed from hotel {hotel_id}"}

@router.put("/{hotel_id}/cover-image", response_model=dict)
def set_hotel_cover_image(
    *,
    db: Session = Depends(get_db),
    hotel_id: int,
    request: SetCoverImageRequest,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Set the cover image for a hotel using Cloudflare Image ID.
    """
    success = hotel_service.set_cover_image(db, hotel_id=hotel_id, image_id=request.image_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hotel not found")
    return {"status": "success", "message": f"Cover image set for hotel {hotel_id}"}
