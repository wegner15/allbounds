from typing import Any, List

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.redis_cache import cache_endpoint, invalidate_cache_pattern
from app.models.user import User
from app.schemas.activity import (
    ActivityResponse,
    ActivityCreate,
    ActivityUpdate,
    ActivityTripsResponse,
    PaginatedActivityResponse,
)
from app.services.activity import activity_service
from app.services.indexnow import is_entity_public, notify_entity_change
from app.auth.dependencies import get_current_user, has_permission
from pydantic import BaseModel

class ReorderItem(BaseModel):
    id: int
    order_index: int


class ReorderRequest(BaseModel):
    orders: List[ReorderItem]


router = APIRouter()


# NOTE: must be declared before the "/{activity_id}" routes.
@router.patch("/reorder", status_code=status.HTTP_200_OK)
def reorder_activities_bulk(
    *,
    request: ReorderRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Bulk-update the manual display order of activities.
    """
    if not activity_service.reorder_activities_bulk(db, [item.dict() for item in request.orders]):
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to reorder activities")
    invalidate_cache_pattern("cache:*")
    return {"message": "Activities reordered successfully"}


@router.get("/paginated", response_model=PaginatedActivityResponse)
def get_paginated_activities(
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=100, description="Items per page"),
    search: str = Query(None, description="Search term for activity name or description"),
    country_id: int = Query(None, description="Filter by country ID"),
    tag: str = Query(None, description="Filter by tag slug"),
    include_inactive: bool = Query(True, description="Include inactive activities"),
    order_by: str = Query("order_index", description="Field to order by (order_index = manual order)"),
    order: str = Query("asc", description="Order direction (asc/desc); ignored for order_index"),
) -> Any:
    """
    Retrieve paginated list of activities for admin list view.
    """
    import math
    items, total = activity_service.get_paginated_activities(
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
        "items": [ActivityResponse.from_orm(item) for item in items],
        "total": total,
        "page": page,
        "size": limit,
        "pages": pages,
    }

@router.get("/", response_model=List[ActivityResponse])
def get_activities(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
    country_id: int = Query(None, description="Filter activities by country ID"),
    country: str = Query(None, description="Filter activities by country name"),
    featured: bool = Query(None, description="Filter activities by featured status"),
    tag: str = Query(None, description="Filter activities by tag slug"),
) -> Any:
    """
    Retrieve all activities.
    """
    if country:
        # Find country by name and get activities for that country
        from app.models.country import Country
        country_obj = db.query(Country).filter(Country.name == country, Country.is_active == True).first()
        if country_obj:
            activities = activity_service.get_activities_by_country(db, country_id=country_obj.id, skip=skip, limit=limit)
        else:
            activities = []
    elif country_id:
        activities = activity_service.get_activities_by_country(db, country_id=country_id, skip=skip, limit=limit)
    elif featured is not None and featured:
        activities = activity_service.get_featured_activities(db, skip=skip, limit=limit, country=country, tag=tag)
    else:
        activities = activity_service.get_activities(db, skip=skip, limit=limit, tag=tag)
    # CRITICAL: Serialize to Pydantic to prevent lazy-loading
    return [ActivityResponse.from_orm(activity) for activity in activities]

@router.get("/featured", response_model=List[ActivityResponse])
def get_featured_activities(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
    country: str = Query(None, description="Filter featured activities by country name"),
    tag: str = Query(None, description="Filter featured activities by tag slug")
) -> Any:
    """
    Retrieve featured activities, optionally filtered by country.
    """
    activities = activity_service.get_featured_activities(db, skip=skip, limit=limit, country=country, tag=tag)
    # CRITICAL: Serialize to Pydantic to prevent lazy-loading
    return [ActivityResponse.from_orm(activity) for activity in activities]

@router.get("/{activity_id}", response_model=ActivityResponse)
def get_activity(
    activity_id: int,
    db: Session = Depends(get_db),
) -> Any:
    """
    Retrieve a specific activity by ID.
    """
    activity = activity_service.get_activity(db, activity_id=activity_id)
    if activity is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found")
    return activity

@router.get("/slug/{slug}", response_model=ActivityResponse)
def get_activity_by_slug(
    slug: str,
    db: Session = Depends(get_db),
) -> Any:
    """
    Retrieve a specific activity by slug.
    """
    activity = activity_service.get_activity_by_slug(db, slug=slug)
    if activity is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found")
    return activity

@router.get("/{activity_id}/trips", response_model=ActivityTripsResponse)
def get_activity_trips(
    activity_id: int,
    db: Session = Depends(get_db),
) -> Any:
    """
    Retrieve all packages and group trips that include this activity.
    """
    from app.schemas.package import PackageListResponse
    from app.schemas.group_trip import GroupTripResponse

    activity = activity_service.get_activity(db, activity_id=activity_id)
    if activity is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found")
    
    trips = activity_service.get_activity_trips(db, activity_id=activity_id)
    
    return {
        "packages": [PackageListResponse.from_orm(p) for p in trips["packages"]],
        "group_trips": [GroupTripResponse.from_orm(gt) for gt in trips["group_trips"]],
        "total_packages": trips["total_packages"],
        "total_group_trips": trips["total_group_trips"]
    }

@router.get("/slug/{slug}/trips", response_model=ActivityTripsResponse)
def get_activity_trips_by_slug(
    slug: str,
    db: Session = Depends(get_db),
) -> Any:
    """
    Retrieve all packages and group trips that include this activity by slug.
    """
    from app.schemas.package import PackageListResponse
    from app.schemas.group_trip import GroupTripResponse

    activity = activity_service.get_activity_by_slug(db, slug=slug)
    if activity is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found")
    
    trips = activity_service.get_activity_trips(db, activity_id=activity.id)
    
    return {
        "packages": [PackageListResponse.from_orm(p) for p in trips["packages"]],
        "group_trips": [GroupTripResponse.from_orm(gt) for gt in trips["group_trips"]],
        "total_packages": trips["total_packages"],
        "total_group_trips": trips["total_group_trips"]
    }

@router.post("/", response_model=ActivityResponse)
def create_activity(
    *,
    db: Session = Depends(get_db),
    activity_in: ActivityCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(has_permission("content:create")),
) -> Any:
    """
    Create new activity.
    """
    activity = activity_service.create_activity(db, activity_in)
    notify_entity_change(background_tasks, "activity", activity, db=db)
    return activity

@router.put("/{activity_id}", response_model=ActivityResponse)
def update_activity(
    *,
    db: Session = Depends(get_db),
    activity_id: int,
    activity_in: ActivityUpdate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Update an activity.
    """
    activity = activity_service.get_activity(db, activity_id=activity_id)
    if activity is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found")
    was_public = is_entity_public(activity)
    activity = activity_service.update_activity(db, activity_id=activity_id, activity_update=activity_in)
    notify_entity_change(background_tasks, "activity", activity, db=db, force=was_public)
    return activity

@router.delete("/{activity_id}", response_model=ActivityResponse)
def delete_activity(
    *,
    db: Session = Depends(get_db),
    activity_id: int,
    current_user: User = Depends(has_permission("content:delete")),
) -> Any:
    """
    Delete an activity.
    """
    activity = activity_service.get_activity(db, activity_id=activity_id)
    if activity is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found")
    activity_service.delete_activity(db, activity_id=activity_id)
    return activity

@router.post("/{activity_id}/countries/{country_id}", response_model=ActivityResponse)
def add_activity_to_country(
    *,
    db: Session = Depends(get_db),
    activity_id: int,
    country_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Add an activity to a country.
    """
    activity = activity_service.add_activity_to_country(db, activity_id=activity_id, country_id=country_id)
    if activity is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity or country not found")
    return activity

@router.delete("/{activity_id}/countries/{country_id}", response_model=ActivityResponse)
def remove_activity_from_country(
    *,
    db: Session = Depends(get_db),
    activity_id: int,
    country_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Remove an activity from a country.
    """
    activity = activity_service.remove_activity_from_country(db, activity_id=activity_id, country_id=country_id)
    if activity is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity or country not found")
    return activity

@router.post("/{activity_id}/gallery/{media_id}", response_model=ActivityResponse)
def add_media_to_gallery(
    *,
    db: Session = Depends(get_db),
    activity_id: int,
    media_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Add a media asset to an activity's gallery.
    """
    activity = activity_service.add_media_to_activity_gallery(db, activity_id=activity_id, media_id=media_id)
    if activity is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity or media not found")
    return activity

@router.delete("/{activity_id}/gallery/{media_id}", response_model=ActivityResponse)
def remove_media_from_gallery(
    *,
    db: Session = Depends(get_db),
    activity_id: int,
    media_id: int,
    current_user: User = Depends(has_permission("content:update")),
) -> Any:
    """
    Remove a media asset from an activity's gallery.
    """
    activity = activity_service.remove_media_from_activity_gallery(db, activity_id=activity_id, media_id=media_id)
    if activity is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity or media not found")
    return activity
