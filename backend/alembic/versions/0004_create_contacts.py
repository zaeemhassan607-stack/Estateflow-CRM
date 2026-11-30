"""create contacts table

Revision ID: 0004
Revises: 0003
Create Date: 2026-11-30
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0004"
down_revision: Union[str, None] = "0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "contacts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("full_name", sa.String(120), nullable=False),
        sa.Column("email", sa.String(255), nullable=True),
        sa.Column("phone", sa.String(30), nullable=False),
        sa.Column("city", sa.String(80), nullable=True),
        sa.Column("contact_type", sa.String(20), nullable=False, server_default="buyer"),
        sa.Column("company", sa.String(120), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("linked_lead_id", sa.Integer(), sa.ForeignKey("leads.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_contacts_full_name", "contacts", ["full_name"])
    op.create_index("ix_contacts_email", "contacts", ["email"])
    op.create_index("ix_contacts_phone", "contacts", ["phone"])
    op.create_index("ix_contacts_city", "contacts", ["city"])
    op.create_index("ix_contacts_contact_type", "contacts", ["contact_type"])
    op.create_index("ix_contacts_linked_lead_id", "contacts", ["linked_lead_id"])
    op.create_index("ix_contacts_type_city", "contacts", ["contact_type", "city"])


def downgrade() -> None:
    op.drop_index("ix_contacts_type_city", table_name="contacts")
    op.drop_index("ix_contacts_linked_lead_id", table_name="contacts")
    op.drop_index("ix_contacts_contact_type", table_name="contacts")
    op.drop_index("ix_contacts_city", table_name="contacts")
    op.drop_index("ix_contacts_phone", table_name="contacts")
    op.drop_index("ix_contacts_email", table_name="contacts")
    op.drop_index("ix_contacts_full_name", table_name="contacts")
    op.drop_table("contacts")
