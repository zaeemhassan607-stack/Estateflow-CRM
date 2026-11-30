from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, or_
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.appointment import Appointment
from app.models.contact import Contact
from app.models.lead import Lead
from app.models.property import Property
from app.models.user import User
from app.schemas.appointment import AppointmentCreate, AppointmentRead, AppointmentUpdate

router = APIRouter(prefix="/appointments", tags=["Appointments"])

def validate_links(db: Session, payload, current_user: User):
    for model, field, label in [(Lead, "lead_id", "Lead"), (Contact, "contact_id", "Contact"), (Property, "property_id", "Property")]:
        value = getattr(payload, field)
        if value is not None and db.get(model, value) is None:
            raise HTTPException(status_code=400, detail=f"Selected {label.lower()} does not exist")
    assignee_id = payload.assigned_to_id or current_user.id
    assignee = db.get(User, assignee_id)
    if assignee is None or not assignee.is_active:
        raise HTTPException(status_code=400, detail="Assigned agent does not exist or is inactive")
    return assignee_id

@router.get("", response_model=list[AppointmentRead])
def list_appointments(search: str | None = Query(default=None, max_length=100), status_filter: str | None = Query(default=None, alias="status"), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    statement = select(Appointment).order_by(Appointment.starts_at.asc())
    if search:
        term = f"%{search.strip()}%"
        statement = statement.where(or_(Appointment.title.ilike(term), Appointment.location.ilike(term)))
    if status_filter:
        statement = statement.where(Appointment.status == status_filter)
    return db.scalars(statement).all()

@router.post("", response_model=AppointmentRead, status_code=status.HTTP_201_CREATED)
def create_appointment(payload: AppointmentCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    assignee_id = validate_links(db, payload, current_user)
    appointment = Appointment(**payload.model_dump(exclude={"assigned_to_id"}), assigned_to_id=assignee_id, created_by_id=current_user.id)
    db.add(appointment); db.commit(); db.refresh(appointment)
    return appointment

@router.get("/{appointment_id}", response_model=AppointmentRead)
def get_appointment(appointment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    appointment = db.get(Appointment, appointment_id)
    if appointment is None: raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.put("/{appointment_id}", response_model=AppointmentRead)
def update_appointment(appointment_id: int, payload: AppointmentUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    appointment = db.get(Appointment, appointment_id)
    if appointment is None: raise HTTPException(status_code=404, detail="Appointment not found")
    assignee_id = validate_links(db, payload, current_user)
    for key, value in payload.model_dump(exclude={"assigned_to_id"}).items(): setattr(appointment, key, value)
    appointment.assigned_to_id = assignee_id
    db.commit(); db.refresh(appointment)
    return appointment

@router.patch("/{appointment_id}/status", response_model=AppointmentRead)
def update_appointment_status(appointment_id: int, status_value: str = Query(..., alias="status"), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if status_value not in {"scheduled", "completed", "cancelled", "no_show"}:
        raise HTTPException(status_code=400, detail="Invalid appointment status")
    appointment = db.get(Appointment, appointment_id)
    if appointment is None: raise HTTPException(status_code=404, detail="Appointment not found")
    appointment.status = status_value; db.commit(); db.refresh(appointment)
    return appointment

@router.delete("/{appointment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_appointment(appointment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    appointment = db.get(Appointment, appointment_id)
    if appointment is None: raise HTTPException(status_code=404, detail="Appointment not found")
    db.delete(appointment); db.commit()
    return None
