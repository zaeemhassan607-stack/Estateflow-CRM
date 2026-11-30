from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.lead import Lead
from app.models.user import User
from app.schemas.lead import LeadCreate, LeadRead, LeadUpdate

router = APIRouter(prefix="/leads", tags=["Leads"])


def resolve_assignee(db: Session, requested_id: int | None, current_user: User) -> int:
    assignee_id = requested_id or current_user.id
    assignee = db.get(User, assignee_id)
    if assignee is None or not assignee.is_active:
        raise HTTPException(status_code=400, detail="Assigned agent does not exist or is inactive")
    return assignee_id


@router.get("", response_model=list[LeadRead])
def list_leads(
    search: str | None = Query(default=None, max_length=100),
    status_filter: str | None = Query(default=None, alias="status"),
    source: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    statement = select(Lead).order_by(Lead.created_at.desc())
    if search:
        term = f"%{search.strip()}%"
        statement = statement.where(or_(Lead.full_name.ilike(term), Lead.email.ilike(term), Lead.phone.ilike(term), Lead.city.ilike(term)))
    if status_filter:
        statement = statement.where(Lead.status == status_filter)
    if source:
        statement = statement.where(Lead.source == source)
    return db.scalars(statement).all()


@router.post("", response_model=LeadRead, status_code=status.HTTP_201_CREATED)
def create_lead(payload: LeadCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    data = payload.model_dump()
    assigned_to_id = resolve_assignee(db, data.pop("assigned_to_id"), current_user)
    lead = Lead(**data, assigned_to_id=assigned_to_id, created_by_id=current_user.id)
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return lead


@router.get("/{lead_id}", response_model=LeadRead)
def get_lead(lead_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    lead = db.get(Lead, lead_id)
    if lead is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.put("/{lead_id}", response_model=LeadRead)
def update_lead(lead_id: int, payload: LeadUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    lead = db.get(Lead, lead_id)
    if lead is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    data = payload.model_dump()
    data["assigned_to_id"] = resolve_assignee(db, data.get("assigned_to_id"), current_user)
    for key, value in data.items():
        if key != "assigned_to_id" or value is not None:
            setattr(lead, key, value)
    db.commit()
    db.refresh(lead)
    return lead


@router.delete("/{lead_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_lead(lead_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    lead = db.get(Lead, lead_id)
    if lead is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    db.delete(lead)
    db.commit()
    return None
