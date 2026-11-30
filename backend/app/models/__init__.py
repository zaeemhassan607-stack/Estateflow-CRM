# Import every model here so Alembic can discover them.
from app.models.base import Base  # noqa: F401
from app.models.user import User  # noqa: F401
from app.models.property import Property  # noqa: F401

from app.models.lead import Lead  # noqa: F401

from app.models.contact import Contact  # noqa: F401

from app.models.deal import Deal  # noqa: F401

from app.models.appointment import Appointment  # noqa: F401

from app.models.task import TaskItem  # noqa: F401

from app.models.demo_seed import DemoSeedRecord  # noqa: F401
