"""Demo data seeder / remover.

Safety model
------------
* Every row the seeder creates is registered in `demo_seed_records` as (entity, seed_key, record_id).
* Seeding skips any (entity, seed_key) that is already registered and still exists -> no duplicates.
  It only ever INSERTs; it never updates or deletes existing rows.
* Removal deletes ONLY registered ids, children first. A demo row that is still referenced by a
  real (non-demo) row is kept, so real records are never modified (no FK SET NULL side-effects).
* Both operations run in one transaction (all-or-nothing) under a Postgres advisory lock so two
  simultaneous clicks cannot create duplicates.
"""
from datetime import date, datetime, time, timedelta, timezone

from sqlalchemy import delete, select, text
from sqlalchemy.orm import Session

from app.models.appointment import Appointment
from app.models.contact import Contact
from app.models.deal import Deal
from app.models.demo_seed import DemoSeedRecord
from app.models.lead import Lead
from app.models.property import Property
from app.models.task import TaskItem
from app.models.user import User
from app.services import demo_data

PKT = timezone(timedelta(hours=5))  # Pakistan Standard Time (no DST)
ADVISORY_LOCK_KEY = 7340112001

# entity -> (model, response/module name). Order = creation order (parents first).
ENTITIES = {
    "property": (Property, "properties"),
    "lead": (Lead, "leads"),
    "contact": (Contact, "contacts"),
    "deal": (Deal, "deals"),
    "appointment": (Appointment, "appointments"),
    "task": (TaskItem, "tasks"),
}
MODULE_NAMES = [name for _, name in ENTITIES.values()]
EXPECTED_COUNTS = {
    "properties": len(demo_data.PROPERTIES),
    "leads": len(demo_data.LEADS),
    "contacts": len(demo_data.CONTACTS),
    "deals": len(demo_data.DEALS),
    "appointments": len(demo_data.APPOINTMENTS),
    "tasks": len(demo_data.TASKS),
}

# parent entity -> [(child model, fk column name)] used to protect demo rows referenced by real rows.
REFERENCED_BY = {
    "property": [(Deal, "property_id"), (Appointment, "property_id")],
    "lead": [(Deal, "lead_id"), (Contact, "linked_lead_id"), (Appointment, "lead_id"), (TaskItem, "lead_id")],
    "contact": [(Appointment, "contact_id"), (TaskItem, "contact_id")],
    "deal": [(TaskItem, "deal_id")],
}
REMOVAL_ORDER = ["task", "appointment", "contact", "deal", "lead", "property"]


def _lock(db: Session) -> None:
    if db.get_bind().dialect.name == "postgresql":
        db.execute(text("SELECT pg_advisory_xact_lock(:k)"), {"k": ADVISORY_LOCK_KEY})


def _registered(db: Session, entity: str, prune: bool = True) -> dict[str, int]:
    """seed_key -> record_id for demo rows of `entity` that still exist.

    With prune=True, registry rows whose record was deleted manually are forgotten (so a re-run can
    re-create them). Read-only callers pass prune=False.
    """
    model = ENTITIES[entity][0]
    rows = db.execute(
        select(DemoSeedRecord.seed_key, DemoSeedRecord.record_id).where(DemoSeedRecord.entity == entity)
    ).all()
    if not rows:
        return {}
    alive = set(db.scalars(select(model.id).where(model.id.in_([r[1] for r in rows]))).all())
    stale = [r[0] for r in rows if r[1] not in alive]
    if stale and prune:
        db.execute(delete(DemoSeedRecord).where(DemoSeedRecord.entity == entity, DemoSeedRecord.seed_key.in_(stale)))
    return {r[0]: r[1] for r in rows if r[1] in alive}


def _assignees(db: Session, admin: User) -> list[int]:
    ids = list(db.scalars(select(User.id).where(User.is_active.is_(True)).order_by(User.id.asc())).all())
    return ids or [admin.id]


def get_status(db: Session) -> dict:
    """How many demo rows currently exist per module (read-only)."""
    counts = {}
    for entity, (_, name) in ENTITIES.items():
        counts[name] = len(_registered(db, entity, prune=False))
    return {"counts": counts, "total": sum(counts.values()), "expected": EXPECTED_COUNTS}


def seed_demo_data(db: Session, admin: User) -> dict:
    """Insert the demo dataset. Caller handles commit/rollback. Returns per-module inserted/skipped counts."""
    _lock(db)
    now_pkt = datetime.now(PKT)
    today: date = now_pkt.date()
    agents = _assignees(db, admin)

    ids: dict[str, dict[str, int]] = {e: _registered(db, e) for e in ENTITIES}
    inserted = {name: 0 for name in MODULE_NAMES}
    skipped = {name: 0 for name in MODULE_NAMES}

    def add(entity: str, key: str, obj) -> None:
        db.add(obj)
        db.flush()  # populate obj.id
        db.add(DemoSeedRecord(entity=entity, seed_key=key, record_id=obj.id))
        ids[entity][key] = obj.id
        inserted[ENTITIES[entity][1]] += 1

    def assignee(index: int) -> int:
        return agents[index % len(agents)]

    for p in demo_data.PROPERTIES:
        if p["key"] in ids["property"]:
            skipped["properties"] += 1
            continue
        fields = {k: v for k, v in p.items() if k != "key"}
        add("property", p["key"], Property(**fields, currency="PKR", created_by_id=admin.id))

    for i, l in enumerate(demo_data.LEADS):
        if l["key"] in ids["lead"]:
            skipped["leads"] += 1
            continue
        fields = {k: v for k, v in l.items() if k != "key"}
        add("lead", l["key"], Lead(**fields, assigned_to_id=assignee(i), created_by_id=admin.id))

    for c in demo_data.CONTACTS:
        if c["key"] in ids["contact"]:
            skipped["contacts"] += 1
            continue
        fields = {k: v for k, v in c.items() if k not in ("key", "linked_lead")}
        linked = ids["lead"][c["linked_lead"]] if c["linked_lead"] else None
        add("contact", c["key"], Contact(**fields, linked_lead_id=linked, created_by_id=admin.id))

    for i, d in enumerate(demo_data.DEALS):
        if d["key"] in ids["deal"]:
            skipped["deals"] += 1
            continue
        add("deal", d["key"], Deal(
            title=d["title"], lead_id=ids["lead"][d["lead"]], property_id=ids["property"][d["property"]],
            value=d["value"], stage=d["stage"], expected_close_date=today + timedelta(days=d["close_in_days"]),
            notes=d["notes"], assigned_to_id=assignee(i), created_by_id=admin.id,
        ))

    for i, a in enumerate(demo_data.APPOINTMENTS):
        if a["key"] in ids["appointment"]:
            skipped["appointments"] += 1
            continue
        starts = datetime.combine(today + timedelta(days=a["day_offset"]), time(a["hour"], a["minute"]), tzinfo=PKT)
        add("appointment", a["key"], Appointment(
            title=a["title"], appointment_type=a["appointment_type"], starts_at=starts,
            ends_at=starts + timedelta(minutes=a["minutes"]), status=a["status"], location=a["location"], notes=a["notes"],
            lead_id=ids["lead"][a["lead"]] if a["lead"] else None,
            contact_id=ids["contact"][a["contact"]] if a["contact"] else None,
            property_id=ids["property"][a["property"]],
            assigned_to_id=assignee(i), created_by_id=admin.id,
        ))

    for i, t in enumerate(demo_data.TASKS):
        if t["key"] in ids["task"]:
            skipped["tasks"] += 1
            continue
        add("task", t["key"], TaskItem(
            title=t["title"], description=t["description"], status=t["status"], priority=t["priority"],
            due_date=today + timedelta(days=t["due_in_days"]),
            lead_id=ids["lead"][t["lead"]] if t["lead"] else None,
            contact_id=ids["contact"][t["contact"]] if t["contact"] else None,
            deal_id=ids["deal"][t["deal"]] if t["deal"] else None,
            assigned_to_id=assignee(i), created_by_id=admin.id,
        ))

    return {"inserted": inserted, "skipped": skipped, "total_inserted": sum(inserted.values())}


def remove_demo_data(db: Session) -> dict:
    """Delete only seeder-created rows (children first). Caller handles commit/rollback."""
    _lock(db)
    removed = {name: 0 for name in MODULE_NAMES}
    kept = {name: 0 for name in MODULE_NAMES}

    for entity in REMOVAL_ORDER:
        model, name = ENTITIES[entity]
        demo_ids = set(_registered(db, entity).values())
        if not demo_ids:
            continue

        # Never delete a demo row that a real (or otherwise surviving) row still points to.
        blocked: set[int] = set()
        for child_model, column in REFERENCED_BY.get(entity, []):
            fk = getattr(child_model, column)
            blocked.update(db.scalars(select(fk).where(fk.in_(list(demo_ids))).distinct()).all())

        deletable = demo_ids - blocked
        if deletable:
            db.execute(delete(model).where(model.id.in_(list(deletable))))
            db.execute(delete(DemoSeedRecord).where(
                DemoSeedRecord.entity == entity, DemoSeedRecord.record_id.in_(list(deletable))))
        removed[name] = len(deletable)
        kept[name] = len(blocked & demo_ids)

    return {"removed": removed, "kept": kept, "total_removed": sum(removed.values()), "total_kept": sum(kept.values())}
