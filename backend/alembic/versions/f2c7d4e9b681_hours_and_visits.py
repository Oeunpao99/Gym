"""plan hours, member balance and visits

Revision ID: f2c7d4e9b681
Revises: e8b3f1d7a954
Create Date: 2026-12-31 11:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f2c7d4e9b681'
down_revision: Union[str, None] = 'e8b3f1d7a954'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('membership_types', sa.Column('hours', sa.Integer(), nullable=True))
    op.add_column('members', sa.Column('minutes_left', sa.Integer(), nullable=True))
    op.create_table('visits',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('member_id', sa.Integer(), nullable=False),
    sa.Column('branch', sa.String(length=120), nullable=True),
    sa.Column('checked_in_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('checked_out_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('minutes_used', sa.Integer(), nullable=True),
    sa.ForeignKeyConstraint(['member_id'], ['members.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_visits_member_id'), 'visits', ['member_id'], unique=False)
    op.create_index(op.f('ix_visits_checked_in_at'), 'visits', ['checked_in_at'], unique=False)
    op.create_index(
        'uq_visits_one_open_per_member', 'visits', ['member_id'], unique=True,
        postgresql_where=sa.text('checked_out_at IS NULL'),
    )


def downgrade() -> None:
    op.drop_table('visits')
    op.drop_column('members', 'minutes_left')
    op.drop_column('membership_types', 'hours')
