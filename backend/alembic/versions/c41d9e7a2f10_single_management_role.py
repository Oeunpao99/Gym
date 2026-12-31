"""single management role

Revision ID: c41d9e7a2f10
Revises: 7b696e38b8c3
Create Date: 2026-12-31 09:30:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'c41d9e7a2f10'
down_revision: Union[str, None] = '7b696e38b8c3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Existing accounts are kept; every one of them gets full access.
    op.execute("UPDATE users SET role = 'Management'")


def downgrade() -> None:
    # The original roles are not recoverable; CEO is the full-access equivalent.
    op.execute("UPDATE users SET role = 'CEO' WHERE role = 'Management'")
