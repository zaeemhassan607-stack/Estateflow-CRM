from pydantic import BaseModel


class DemoDataStatus(BaseModel):
    counts: dict[str, int]
    total: int
    expected: dict[str, int]


class DemoSeedResult(BaseModel):
    message: str
    inserted: dict[str, int]
    skipped: dict[str, int]
    total_inserted: int


class DemoRemoveResult(BaseModel):
    message: str
    removed: dict[str, int]
    kept: dict[str, int]
    total_removed: int
    total_kept: int
