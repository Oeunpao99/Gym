from pydantic import Field

from app.schemas.common import ORMModel


class MembershipTypeIn(ORMModel):
    name: str
    hours: int = Field(ge=1)
    price: float = Field(0, ge=0)
    description: str | None = ""


class MembershipTypeOut(MembershipTypeIn):
    id: int
    # Packages from before hours were required may have none, which means unlimited.
    hours: int | None
