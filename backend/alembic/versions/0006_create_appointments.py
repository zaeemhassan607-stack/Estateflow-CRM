"""create appointments table
Revision ID: 0006
Revises: 0005
Create Date: 2026-11-30
"""
from typing import Sequence, Union
import sqlalchemy as sa
from alembic import op

revision: str = "0006"
down_revision: Union[str, None] = "0005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    op.create_table(
        "appointments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("appointment_type", sa.String(20), nullable=False, server_default="viewing"),
        sa.Column("starts_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ends_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("status", sa.String(20), nullable=False, server_default="scheduled"),
        sa.Column("location", sa.String(255), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("lead_id", sa.Integer(), sa.ForeignKey("leads.id", ondelete="SET NULL"), nullable=True),
        sa.Column("contact_id", sa.Integer(), sa.ForeignKey("contacts.id", ondelete="SET NULL"), nullable=True),
        sa.Column("property_id", sa.Integer(), sa.ForeignKey("properties.id", ondelete="SET NULL"), nullable=True),
        sa.Column("assigned_to_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("created_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    for name, col in [
        ("ix_appointments_id", "id"), ("ix_appointments_title", "title"),
        ("ix_appointments_starts_at", "starts_at"), ("ix_appointments_status", "status"),
        ("ix_appointments_lead_id", "lead_id"), ("ix_appointments_contact_id", "contact_id"),
        ("ix_appointments_property_id", "property_id"), ("ix_appointments_assigned_to_id", "assigned_to_id"),
    ]:
        op.create_index(name, "appointments", [col])
    op.create_index("ix_appointments_start_status", "appointments", ["starts_at", "status"])

def downgrade() -> None:
    op.drop_index("ix_appointments_start_status", table_name="appointments")
    for name in ["ix_appointments_assigned_to_id", "ix_appointments_property_id", "ix_appointments_contact_id", "ix_appointments_lead_id", "ix_appointments_status", "ix_appointments_starts_at", "ix_appointments_title", "ix_appointments_id"]:
        op.drop_index(name, table_name="appointments")
    op.drop_table("appointments")
