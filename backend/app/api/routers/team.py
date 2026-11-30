from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.core.security import hash_password
from app.db.session import get_db
from app.models.user import User
from app.schemas.team import TeamMemberCreate, TeamMemberUpdate
from app.schemas.user import UserRead

router = APIRouter(prefix="/team", tags=["Team"])

def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Admin access required")
    return user

@router.get("", response_model=list[UserRead])
def list_team(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    return list(db.scalars(select(User).order_by(User.created_at.asc())).all())

@router.post("", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_team_member(data: TeamMemberCreate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    email = str(data.email).lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists")
    if data.role not in {"admin", "agent"}:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Role must be admin or agent")
    member = User(full_name=data.full_name.strip(), email=email, hashed_password=hash_password(data.password), role=data.role)
    db.add(member); db.commit(); db.refresh(member)
    return member

@router.patch("/{member_id}", response_model=UserRead)
def update_team_member(member_id: int, data: TeamMemberUpdate, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    member = db.get(User, member_id)
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Team member not found")
    changes = data.model_dump(exclude_unset=True)
    if "role" in changes and changes["role"] not in {"admin", "agent"}:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Role must be admin or agent")
    if member.id == admin.id and changes.get("is_active") is False:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You cannot deactivate your own account")
    becoming_non_admin = member.role == "admin" and changes.get("role") == "agent"
    deactivating_admin = member.role == "admin" and changes.get("is_active") is False
    if becoming_non_admin or deactivating_admin:
        active_admins = db.scalar(select(func.count(User.id)).where(User.role == "admin", User.is_active.is_(True))) or 0
        if active_admins <= 1:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Workspace must have at least one active admin")
    for key, value in changes.items():
        setattr(member, key, value)
    db.commit(); db.refresh(member)
    return member
