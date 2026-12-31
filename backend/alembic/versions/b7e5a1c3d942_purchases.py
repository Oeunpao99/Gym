"""purchases: packages sold to members

Revision ID: b7e5a1c3d942
Revises: a9c4e2d7b138
Create Date: 2026-12-31 16:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b7e5a1c3d942'
down_revision: Union[str, None] = 'a9c4e2d7b138'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'purchases',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('member_id', sa.Integer(), sa.ForeignKey('members.id', ondelete='SET NULL'), nullable=True),
        sa.Column('member_name', sa.String(120), nullable=False),
        sa.Column('member_code', sa.String(20), nullable=False),
        sa.Column('package', sa.String(40), nullable=False),
        sa.Column('hours', sa.Integer(), nullable=True),
        sa.Column('bonus_hours', sa.Integer(), nullable=False),
        sa.Column('price', sa.Numeric(10, 2), nullable=False),
        sa.Column('promotion', sa.String(200), nullable=True),
        sa.Column('branch', sa.String(120), nullable=True),
        sa.Column('sold_by', sa.String(120), nullable=True),
        sa.Column('purchased_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index(op.f('ix_purchases_member_id'), 'purchases', ['member_id'])
    op.create_index(op.f('ix_purchases_purchased_at'), 'purchases', ['purchased_at'])
    # Promotions now give bonus hours; ones that gave extra days or months no longer do anything.
    op.execute("UPDATE promotions SET status = 'Inactive' WHERE extra_duration_unit <> 'hours'")


def downgrade() -> None:
    op.drop_table('purchases')
