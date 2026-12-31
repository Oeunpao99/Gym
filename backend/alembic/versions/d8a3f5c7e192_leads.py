"""leads from the Telegram bot, and their messages

Revision ID: d8a3f5c7e192
Revises: c2f8d6b4e071
Create Date: 2026-12-31 20:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd8a3f5c7e192'
down_revision: Union[str, None] = 'c2f8d6b4e071'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'leads',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('telegram_chat_id', sa.BigInteger(), nullable=False, unique=True),
        sa.Column('telegram_username', sa.String(64), nullable=True),
        sa.Column('name', sa.String(120), nullable=False),
        sa.Column('phone', sa.String(40), nullable=True),
        sa.Column('language', sa.String(2), nullable=False),
        sa.Column('bot_step', sa.String(20), nullable=False),
        sa.Column('goal', sa.String(200), nullable=True),
        sa.Column('start_when', sa.String(20), nullable=True),
        sa.Column('package', sa.String(40), nullable=True),
        sa.Column('stage', sa.String(20), nullable=False),
        sa.Column('needs_reply', sa.Boolean(), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('member_id', sa.Integer(), sa.ForeignKey('members.id', ondelete='SET NULL'), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('contacted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('converted_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_table(
        'lead_messages',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('lead_id', sa.Integer(), sa.ForeignKey('leads.id', ondelete='CASCADE'), nullable=False),
        sa.Column('sender', sa.String(10), nullable=False),
        sa.Column('text', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(op.f('ix_lead_messages_lead_id'), 'lead_messages', ['lead_id'])


def downgrade() -> None:
    op.drop_table('lead_messages')
    op.drop_table('leads')
