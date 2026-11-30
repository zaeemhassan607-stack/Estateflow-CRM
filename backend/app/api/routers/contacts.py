from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.contact import Contact
from app.models.lead import Lead
from app.models.user import User
from app.schemas.contact import ContactCreate, ContactRead, ContactUpdate

router = APIRouter(prefix="/contacts", tags=["Contacts"])


def validate_linked_lead(db: Session, lead_id: int | None) -> None:
    if lead_id is not None and db.get(Lead, lead_id) is None:
        raise HTTPException(status_code=400, detail="Linked lead was not found")


@router.get("", response_model=list[ContactRead])
def list_contacts(
    search: str | None = Query(default=None, max_length=100),
    contact_type: str | None = Query(default=None),
    city: str | None = Query(default=None, max_length=80),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    statement = select(Contact).order_by(Contact.created_at.desc())
    if search:
        term = f"%{search.strip()}%"
        statement = statement.where(or_(Contact.full_name.ilike(term), Contact.email.ilike(term), Contact.phone.ilike(term), Contact.city.ilike(term), Contact.company.ilike(term)))
    if contact_type:
        statement = statement.where(Contact.contact_type == contact_type)
    if city:
        statement = statement.where(Contact.city.ilike(f"%{city.strip()}%"))
    return db.scalars(statement).all()


@router.post("", response_model=ContactRead, status_code=status.HTTP_201_CREATED)
def create_contact(payload: ContactCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    data = payload.model_dump()
    validate_linked_lead(db, data.get("linked_lead_id"))
    contact = Contact(**data, created_by_id=current_user.id)
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return contact


@router.get("/{contact_id}", response_model=ContactRead)
def get_contact(contact_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    contact = db.get(Contact, contact_id)
    if contact is None:
        raise HTTPException(status_code=404, detail="Contact not found")
    return contact


@router.put("/{contact_id}", response_model=ContactRead)
def update_contact(contact_id: int, payload: ContactUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    contact = db.get(Contact, contact_id)
    if contact is None:
        raise HTTPException(status_code=404, detail="Contact not found")
    data = payload.model_dump()
    validate_linked_lead(db, data.get("linked_lead_id"))
    for key, value in data.items():
        setattr(contact, key, value)
    db.commit()
    db.refresh(contact)
    return contact


@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(contact_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    contact = db.get(Contact, contact_id)
    if contact is None:
        raise HTTPException(status_code=404, detail="Contact not found")
    db.delete(contact)
    db.commit()
    return None
