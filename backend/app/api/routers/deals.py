from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.deal import Deal
from app.models.lead import Lead
from app.models.property import Property
from app.models.user import User
from app.schemas.deal import DealCreate, DealRead, DealUpdate

router = APIRouter(prefix="/deals", tags=["Deals Pipeline"])


def validate_links(db: Session, lead_id: int, property_id: int | None, assignee_id: int | None, current_user: User):
    if db.get(Lead, lead_id) is None:
        raise HTTPException(status_code=400, detail="Selected lead does not exist")
    if property_id is not None and db.get(Property, property_id) is None:
        raise HTTPException(status_code=400, detail="Selected property does not exist")
    resolved = assignee_id or current_user.id
    assignee = db.get(User, resolved)
    if assignee is None or not assignee.is_active:
        raise HTTPException(status_code=400, detail="Assigned agent does not exist or is inactive")
    return resolved

@router.get("", response_model=list[DealRead])
def list_deals(search: str | None = Query(default=None, max_length=100), stage: str | None = None, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    statement = select(Deal).order_by(Deal.created_at.desc())
    if search:
        term = f"%{search.strip()}%"
        statement = statement.where(Deal.title.ilike(term))
    if stage:
        statement = statement.where(Deal.stage == stage)
    return db.scalars(statement).all()

@router.post("", response_model=DealRead, status_code=status.HTTP_201_CREATED)
def create_deal(payload: DealCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    data = payload.model_dump()
    assignee = validate_links(db, data["lead_id"], data["property_id"], data.pop("assigned_to_id"), current_user)
    deal = Deal(**data, assigned_to_id=assignee, created_by_id=current_user.id)
    db.add(deal); db.commit(); db.refresh(deal)
    return deal

@router.get("/{deal_id}", response_model=DealRead)
def get_deal(deal_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    deal = db.get(Deal, deal_id)
    if deal is None: raise HTTPException(status_code=404, detail="Deal not found")
    return deal

@router.put("/{deal_id}", response_model=DealRead)
def update_deal(deal_id: int, payload: DealUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    deal = db.get(Deal, deal_id)
    if deal is None: raise HTTPException(status_code=404, detail="Deal not found")
    data = payload.model_dump()
    assignee = validate_links(db, data["lead_id"], data["property_id"], data.pop("assigned_to_id"), current_user)
    for key, value in data.items(): setattr(deal, key, value)
    deal.assigned_to_id = assignee
    db.commit(); db.refresh(deal)
    return deal

@router.patch("/{deal_id}/stage", response_model=DealRead)
def move_deal(deal_id: int, stage: str = Query(...), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    allowed = {"qualification", "viewing", "offer", "negotiation", "won", "lost"}
    if stage not in allowed: raise HTTPException(status_code=400, detail="Invalid pipeline stage")
    deal = db.get(Deal, deal_id)
    if deal is None: raise HTTPException(status_code=404, detail="Deal not found")
    deal.stage = stage; db.commit(); db.refresh(deal)
    return deal

@router.delete("/{deal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_deal(deal_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    deal = db.get(Deal, deal_id)
    if deal is None: raise HTTPException(status_code=404, detail="Deal not found")
    db.delete(deal); db.commit()
    return None
