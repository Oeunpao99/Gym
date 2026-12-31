"""leads: Telegram photo and bio

Revision ID: e4b7c9d2f316
Revises: d8a3f5c7e192
Create Date: 2026-12-31 22:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e4b7c9d2f316'
down_revision: Union[str, None] = 'd8a3f5c7e192'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('leads', sa.Column('photo_url', sa.Text(), nullable=True))
    op.add_column('leads', sa.Column('bio', sa.String(255), nullable=True))
    op.add_column('leads', sa.Column('profile_checked_at', sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column('leads', 'profile_checked_at')
    op.drop_column('leads', 'bio')
    op.drop_column('leads', 'photo_url')
