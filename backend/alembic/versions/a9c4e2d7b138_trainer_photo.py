"""trainer photo

Revision ID: a9c4e2d7b138
Revises: f2c7d4e9b681
Create Date: 2026-12-31 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a9c4e2d7b138'
down_revision: Union[str, None] = 'f2c7d4e9b681'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('trainers', sa.Column('photo_url', sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column('trainers', 'photo_url')
