from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.property import Property
from app.models.user import User
from app.schemas.property import PropertyCreate, PropertyRead, PropertyUpdate

router = APIRouter(prefix="/properties", tags=["Properties"])


@router.get("", response_model=list[PropertyRead])
def list_properties(
    search: str | None = Query(default=None, max_length=100),
    city: str | None = Query(default=None, max_length=80),
    property_type: str | None = Query(default=None),
    listing_type: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    statement = select(Property).order_by(Property.created_at.desc())
    if search:
        term = f"%{search.strip()}%"
        statement = statement.where(or_(
            Property.title.ilike(term),
            Property.city.ilike(term),
            Property.location.ilike(term),
        ))
    if city:
        statement = statement.where(Property.city.ilike(f"%{city.strip()}%"))
    if property_type:
        statement = statement.where(Property.property_type == property_type)
    if listing_type:
        statement = statement.where(Property.listing_type == listing_type)
    if status_filter:
        statement = statement.where(Property.status == status_filter)
    return db.scalars(statement).all()


@router.post("", response_model=PropertyRead, status_code=status.HTTP_201_CREATED)
def create_property(
    payload: PropertyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    property_record = Property(**payload.model_dump(), currency="PKR", created_by_id=current_user.id)
    db.add(property_record)
    db.commit()
    db.refresh(property_record)
    return property_record


@router.get("/{property_id}", response_model=PropertyRead)
def get_property(
    property_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    property_record = db.get(Property, property_id)
    if property_record is None:
        raise HTTPException(status_code=404, detail="Property not found")
    return property_record


@router.put("/{property_id}", response_model=PropertyRead)
def update_property(
    property_id: int,
    payload: PropertyUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    property_record = db.get(Property, property_id)
    if property_record is None:
        raise HTTPException(status_code=404, detail="Property not found")
    for key, value in payload.model_dump().items():
        setattr(property_record, key, value)
    db.commit()
    db.refresh(property_record)
    return property_record


@router.delete("/{property_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_property(
    property_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    property_record = db.get(Property, property_id)
    if property_record is None:
        raise HTTPException(status_code=404, detail="Property not found")
    db.delete(property_record)
    db.commit()
    return None
