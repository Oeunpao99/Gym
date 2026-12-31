"""purchases: how the member paid

Revision ID: c2f8d6b4e071
Revises: b7e5a1c3d942
Create Date: 2026-12-31 18:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c2f8d6b4e071'
down_revision: Union[str, None] = 'b7e5a1c3d942'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('purchases', sa.Column('payment_method', sa.String(20), nullable=True))


def downgrade() -> None:
    op.drop_column('purchases', 'payment_method')
