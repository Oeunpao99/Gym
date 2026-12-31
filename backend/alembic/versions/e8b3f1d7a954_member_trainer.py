"""assign trainer to member

Revision ID: e8b3f1d7a954
Revises: d5a2b8c6e431
Create Date: 2026-12-31 10:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e8b3f1d7a954'
down_revision: Union[str, None] = 'd5a2b8c6e431'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('members', sa.Column('trainer_id', sa.Integer(), nullable=True))
    op.create_index(op.f('ix_members_trainer_id'), 'members', ['trainer_id'], unique=False)
    op.create_foreign_key(
        'members_trainer_id_fkey', 'members', 'trainers', ['trainer_id'], ['id'], ondelete='SET NULL'
    )


def downgrade() -> None:
    op.drop_constraint('members_trainer_id_fkey', 'members', type_='foreignkey')
    op.drop_index(op.f('ix_members_trainer_id'), table_name='members')
    op.drop_column('members', 'trainer_id')
