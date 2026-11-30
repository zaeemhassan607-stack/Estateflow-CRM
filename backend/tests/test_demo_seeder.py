"""Demo seeder tests. Run from backend/:  python -m pytest -v

They use an in-memory SQLite database (foreign keys enforced), so no PostgreSQL is touched.
"""
import os

os.environ["DATABASE_URL"] = "sqlite://"  # tests never use the real database
os.environ["SECRET_KEY"] = "test-secret-key"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, func, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import create_access_token, hash_password
from app.db.session import get_db
from app.main import app
from app.models import (Appointment, Base, Contact, DemoSeedRecord, Deal, Lead, Property, TaskItem, User)

URL = "/api/v1/admin/seed-demo-data"
EXPECTED = {"properties": 12, "leads": 20, "contacts": 15, "deals": 10, "appointments": 8, "tasks": 15}
MODELS = {"properties": Property, "leads": Lead, "contacts": Contact, "deals": Deal,
          "appointments": Appointment, "tasks": TaskItem}


@pytest.fixture()
def ctx():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)

    @event.listens_for(engine, "connect")
    def _fk_on(dbapi_conn, _):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_get_db():
        db = Session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    db = Session()
    admin = User(full_name="Admin User", email="admin@example.com", hashed_password=hash_password("password123"), role="admin")
    agent = User(full_name="Agent User", email="agent@example.com", hashed_password=hash_password("password123"), role="agent")
    db.add_all([admin, agent]); db.commit()
    headers = {
        "admin": {"Authorization": f"Bearer {create_access_token(admin.id)}"},
        "agent": {"Authorization": f"Bearer {create_access_token(agent.id)}"},
    }
    yield TestClient(app), db, headers, admin
    db.close()
    app.dependency_overrides.clear()


def counts(db):
    db.expire_all()
    return {name: db.scalar(select(func.count()).select_from(model)) for name, model in MODELS.items()}


def test_authorization(ctx):
    client, db, headers, _ = ctx
    for method in (client.get, client.post, client.delete):
        assert method(URL).status_code == 401                                   # not logged in
        assert method(URL, headers=headers["agent"]).status_code == 403         # logged in, not admin
    assert sum(counts(db).values()) == 0                                        # nothing was created
    assert client.get(URL, headers=headers["admin"]).status_code == 200


def test_first_run_inserts_everything_with_valid_links(ctx):
    client, db, headers, _ = ctx
    res = client.post(URL, headers=headers["admin"])
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["inserted"] == EXPECTED and body["total_inserted"] == 80
    assert all(f"{n} {name}" in body["message"] for name, n in EXPECTED.items())
    assert counts(db) == EXPECTED

    leads = set(db.scalars(select(Lead.id)))
    props = set(db.scalars(select(Property.id)))
    contacts = set(db.scalars(select(Contact.id)))
    deals = set(db.scalars(select(Deal.id)))
    assert all(d.lead_id in leads and d.property_id in props for d in db.scalars(select(Deal)))
    assert all(a.property_id in props and (a.lead_id in leads or a.contact_id in contacts) for a in db.scalars(select(Appointment)))
    assert all(t.lead_id in leads | {None} and t.contact_id in contacts | {None} and t.deal_id in deals | {None}
               for t in db.scalars(select(TaskItem)))
    assert db.scalar(select(func.count()).select_from(DemoSeedRecord)) == 80
    assert {p.city for p in db.scalars(select(Property))} == {"Lahore", "Islamabad", "Karachi", "Sargodha"}


def test_second_run_creates_no_duplicates(ctx):
    client, db, headers, _ = ctx
    client.post(URL, headers=headers["admin"])
    res = client.post(URL, headers=headers["admin"])
    assert res.status_code == 200
    body = res.json()
    assert body["total_inserted"] == 0 and body["skipped"] == EXPECTED
    assert counts(db) == EXPECTED
    assert db.scalar(select(func.count()).select_from(DemoSeedRecord)) == 80


def test_removal_deletes_only_demo_rows(ctx):
    client, db, headers, admin = ctx
    real_prop = Property(title="Real House", property_type="house", listing_type="sale", price=1, city="Lahore",
                         location="Real Area", created_by_id=admin.id)
    real_lead = Lead(full_name="Real Lead", phone="+92 300 0000000", assigned_to_id=admin.id, created_by_id=admin.id)
    db.add_all([real_prop, real_lead]); db.flush()
    real_deal = Deal(title="Real Deal", lead_id=real_lead.id, property_id=real_prop.id, value=100, assigned_to_id=admin.id, created_by_id=admin.id)
    real_contact = Contact(full_name="Real Contact", phone="+92 300 1111111", linked_lead_id=real_lead.id, created_by_id=admin.id)
    db.add_all([real_deal, real_contact]); db.flush()
    db.add(TaskItem(title="Real Task", deal_id=real_deal.id, lead_id=real_lead.id, assigned_to_id=admin.id, created_by_id=admin.id))
    db.commit()
    real_counts = counts(db)

    client.post(URL, headers=headers["admin"])
    assert client.get(URL, headers=headers["admin"]).json()["total"] == 80

    res = client.delete(URL, headers=headers["admin"])
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["removed"] == EXPECTED and body["total_removed"] == 80 and body["total_kept"] == 0

    assert counts(db) == real_counts                               # only the real rows remain
    assert db.get(Deal, real_deal.id).lead_id == real_lead.id      # real links intact
    assert db.scalar(select(func.count()).select_from(DemoSeedRecord)) == 0
    assert client.get(URL, headers=headers["admin"]).json()["total"] == 0
    assert client.delete(URL, headers=headers["admin"]).json()["total_removed"] == 0   # idempotent

    assert client.post(URL, headers=headers["admin"]).json()["total_inserted"] == 80   # can seed again


def test_removal_keeps_demo_rows_that_real_records_reference(ctx):
    client, db, headers, admin = ctx
    client.post(URL, headers=headers["admin"])
    demo_lead_id = db.scalars(select(DemoSeedRecord.record_id).where(
        DemoSeedRecord.entity == "lead", DemoSeedRecord.seed_key == "L01")).one()
    real_task = TaskItem(title="Real task on demo lead", lead_id=demo_lead_id, assigned_to_id=admin.id, created_by_id=admin.id)
    db.add(real_task); db.commit()

    body = client.delete(URL, headers=headers["admin"]).json()
    assert body["kept"]["leads"] == 1 and body["total_removed"] == 79
    db.expire_all()
    assert db.get(TaskItem, real_task.id).lead_id == demo_lead_id   # the real task was not modified
    assert db.get(Lead, demo_lead_id) is not None


def test_manually_deleted_demo_row_is_recreated_not_duplicated(ctx):
    client, db, headers, _ = ctx
    client.post(URL, headers=headers["admin"])
    task_id = db.scalars(select(DemoSeedRecord.record_id).where(DemoSeedRecord.entity == "task")).first()
    db.delete(db.get(TaskItem, task_id)); db.commit()
    body = client.post(URL, headers=headers["admin"]).json()
    assert body["inserted"]["tasks"] == 1 and body["total_inserted"] == 1
    assert counts(db) == EXPECTED
