from pydantic import BaseModel, ConfigDict, EmailStr, Field
from app.schemas.user import UserRead

class TeamMemberCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=64)
    role: str = "agent"

class TeamMemberUpdate(BaseModel):
    role: str | None = None
    is_active: bool | None = None

class ProfileUpdate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr

class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=64)
