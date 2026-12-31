"""visits: remember the trainer the member had at check-in

Revision ID: f6c1a8e3d527
Revises: e4b7c9d2f316
"""

import sqlalchemy as sa

from alembic import op

revision = "f6c1a8e3d527"
down_revision = "e4b7c9d2f316"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("visits", sa.Column("trainer_id", sa.Integer(), nullable=True))
    op.create_index("ix_visits_trainer_id", "visits", ["trainer_id"])
    op.create_foreign_key(
        "visits_trainer_id_fkey", "visits", "trainers", ["trainer_id"], ["id"], ondelete="SET NULL"
    )
    # Older visits get the member's current trainer, the best that is known about them.
    op.execute("UPDATE visits SET trainer_id = m.trainer_id FROM members m WHERE m.id = visits.member_id")


def downgrade() -> None:
    op.drop_constraint("visits_trainer_id_fkey", "visits", type_="foreignkey")
    op.drop_index("ix_visits_trainer_id", table_name="visits")
    op.drop_column("visits", "trainer_id")
