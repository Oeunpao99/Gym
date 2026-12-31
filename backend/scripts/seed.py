"""Seed base data for production: users, branches, membership types, demo trainers and demo members.

Usage (from the backend container):
    python -m scripts.seed                 # seed everything
    python -m scripts.seed --users         # seed only users
    python -m scripts.seed --branches      # seed only branches
    python -m scripts.seed --memberships   # seed only membership types
    python -m scripts.seed --trainers      # seed only demo trainers
    python -m scripts.seed --members       # seed only demo members
    python -m scripts.seed --many 1500     # top up to 1500 extra members, to test speed
    python -m scripts.seed --remove-many   # remove those extra members and their sales

Safe to run repeatedly: existing table data is left untouched (trainers and
members are only seeded when their table is empty).
"""

import sys
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy import select

from app.database import SessionLocal
from app.models.branch import Branch
from app.models.checkin import Checkin
from app.models.member import Member
from app.models.membership_type import MembershipType
from app.models.purchase import Purchase
from app.models.trainer import Trainer
from app.models.user import User
from app.models.enums import UserRole
from app.security import hash_password
from app.services.dates import today
from app.services.member_codes import make_member_code

USERS = [
    {
        "username": "manager",
        "password": "manager123",
        "name": "Manager",
        "role": UserRole.MANAGEMENT,
        "branch": None,
    },
]

BRANCHES = [
    {"code": "BR-001", "name": "Platter Branch", "address": "Kampot", "phone": "064664644"},
]

# Packages of hours at $3 per hour.
MEMBERSHIP_TYPES = [
    {"name": "100 Hours", "hours": 100, "price": 300, "description": "100 hours"},
    {"name": "300 Hours", "hours": 300, "price": 900, "description": "300 hours"},
    {"name": "600 Hours", "hours": 600, "price": 1800, "description": "600 hours"},
    {"name": "1200 Hours", "hours": 1200, "price": 3600, "description": "1200 hours"},
    {"name": "Free Trial", "hours": 10, "price": 0.0, "description": "10 free hours"},
]

# name, specialty, days since hired
TRAINERS = [
    ("Sambath Keo", "Strength training", 1460),
    ("Sreyneang Ros", "Yoga", 1120),
    ("Vuthy Mao", "Boxing", 980),
    ("Channary Pich", "Weight loss", 830),
    ("Piseth Long", "Bodybuilding", 710),
    ("Maly Seng", "Pilates", 560),
    ("Rathana Oum", "CrossFit", 430),
    ("Kimheng Touch", "Kickboxing", 310),
    ("Leakhena Som", "Zumba", 190),
    ("Borey Chhim", "Mobility and recovery", 75),
]

MEMBERS_PER_BRANCH = 20

SAMPLE_NAMES = [
    "Sokha Chan",
    "Vathana Kim",
    "Rithy Tan",
    "Dara Sok",
    "Bopha Chen",
    "Kosal Heng",
    "Sreypov Lim",
    "Meng Huoy",
    "Davin Prak",
    "Chamroeun Sun",
    "Sovannary Yim",
    "Pisey Nget",
    "Visal Run",
    "Chenda Phon",
    "Ratana Ouk",
    "Veasna Kour",
    "Sokunthea Lay",
    "Narith Both",
    "Dalis Huy",
    "Kunthea Meas",
]


def seed_users(db) -> int:
    count = 0
    for item in USERS:
        exists = db.execute(
            select(User).where(User.username == item["username"])
        ).scalar_one_or_none()
        if exists:
            print(f"  skip user '{item['username']}' (already exists)")
            continue
        db.add(
            User(
                username=item["username"],
                password_hash=hash_password(item["password"]),
                name=item["name"],
                role=item["role"],
                branch=item["branch"],
            )
        )
        count += 1
    return count


def seed_branches(db) -> int:
    count = 0
    for item in BRANCHES:
        exists = db.execute(
            select(Branch).where(Branch.code == item["code"])
        ).scalar_one_or_none()
        if exists:
            print(f"  skip branch '{item['name']}' (already exists)")
            continue
        db.add(Branch(**item))
        count += 1
    return count


def seed_membership_types(db) -> int:
    count = 0
    for item in MEMBERSHIP_TYPES:
        exists = db.execute(
            select(MembershipType).where(MembershipType.name == item["name"])
        ).scalar_one_or_none()
        if exists:
            print(f"  skip membership type '{item['name']}' (already exists)")
            continue
        db.add(MembershipType(**item))
        count += 1
    return count


def seed_membership_types(db) -> int:
    count = 0
    for item in MEMBERSHIP_TYPES:
        exists = db.execute(
            select(MembershipType).where(MembershipType.name == item["name"])
        ).scalar_one_or_none()
        if exists:
            print(f"  skip membership type '{item['name']}' (already exists)")
            continue
        db.add(MembershipType(**item))
        count += 1
    return count


def membership_type_name(membership_types: list[MembershipType], index: int) -> str:
    return membership_types[index % len(membership_types)].name


def expiry_offset_for(index: int) -> int:
    if index >= 18:
        return -12 - (index % 2) * 23
    if index >= 16:
        return 1 + (index % 2) * 4
    return 30 + (index * 11) % 250


def seed_trainers(db) -> int:
    if db.execute(select(Trainer.id).limit(1)).scalar_one_or_none() is not None:
        print("  skip trainers (table already has data)")
        return 0

    db.flush()  # branches added in the same run
    branches = list(db.execute(select(Branch).order_by(Branch.id)).scalars())
    if not branches:
        print("  skip trainers (seed branches first)")
        return 0

    for index, (name, specialty, days_employed) in enumerate(TRAINERS):
        db.add(
            Trainer(
                name=name,
                phone=f"012 {4400 + index:04d}",
                email=f"{name.lower().replace(' ', '.')}@example.com",
                specialty=specialty,
                branch=branches[index % len(branches)].name,
                hire_date=today() - timedelta(days=days_employed),
                photo_url=f"https://i.pravatar.cc/300?img={index + 11}",
            )
        )
    return len(TRAINERS)


def seed_members(db) -> int:
    db.flush()  # branches, packages and trainers added in the same run
    existing = db.execute(select(Member.id).limit(1)).scalar_one_or_none()
    if existing is not None:
        print("  skip members (table already has data)")
        return 0

    branches = list(db.execute(select(Branch).order_by(Branch.id)).scalars())
    membership_types = list(
        db.execute(select(MembershipType).order_by(MembershipType.id)).scalars()
    )
    if not branches or not membership_types:
        print("  skip members (seed branches and membership types first)")
        return 0

    trainer_ids = list(db.execute(select(Trainer.id).order_by(Trainer.id)).scalars())

    count = 0
    now = datetime.now(timezone.utc)
    for branch in branches:
        for index in range(MEMBERS_PER_BRANCH):
            package = membership_types[index % len(membership_types)]
            name = SAMPLE_NAMES[index % len(SAMPLE_NAMES)]
            joined_at = now - timedelta(days=(index * 17) % 170)
            # Most members have used part of their hours; two are low and two have run out.
            total = (package.hours or 0) * 60
            minutes_left = {16: 180, 17: 45, 18: 0, 19: -30}.get(index, total * (100 - index * 5) // 100)

            member = Member(
                member_code=f"SEED-{uuid4().hex[:10]}",
                name=name,
                email=f"{name.lower().replace(' ', '.')}@example.com",
                phone=f"012 {3300 + count:04d}",
                membership_type=package.name,
                join_date=joined_at.date(),
                branch=branch.name,
                trainer_id=trainer_ids[count % len(trainer_ids)] if trainer_ids else None,
                minutes_left=minutes_left,
            )
            db.add(member)
            db.flush()
            member.member_code = make_member_code(member.id)
            member.photo_url = f"https://i.pravatar.cc/300?u={member.member_code}"
            db.add(
                Purchase(
                    member_id=member.id,
                    member_name=member.name,
                    member_code=member.member_code,
                    package=package.name,
                    hours=package.hours,
                    bonus_hours=0,
                    price=package.price,
                    payment_method=("Cash", "KHQR", "Card")[count % 3] if package.price > 0 else None,
                    branch=branch.name,
                    sold_by="Manager",
                    purchased_at=joined_at,
                )
            )
            count += 1
    return count


# Marks the extra members, so that --remove-many never touches anyone else.
MANY_REMARK = "Speed test"

FIRST_NAMES = (
    "Sokha Vathana Rithy Dara Bopha Kosal Sreypov Meng Davin Chamroeun Sovannary Pisey Visal Chenda Ratana "
    "Veasna Sokunthea Narith Dalis Kunthea Borey Sophea Virak Malis Pheakdey Sreymom Samnang Theary Vichea Nita"
).split()
LAST_NAMES = (
    "Chan Kim Tan Sok Chen Heng Lim Huoy Prak Sun Yim Nget Run Phon Ouk Kour Lay Both Huy Meas Keo Ros Mao Pich "
    "Long Seng Oum Touch Som Chhim Nhem Sar Tep Ung Vong Yos Khiev Ly Mom Noun Phan Chea Duong Eng Hang In Kong "
    "Leng Nuon Pen"
).split()


def seed_many(db, target: int) -> int:
    existing = db.query(Member).filter(Member.remarks == MANY_REMARK).count()
    branches = [b.name for b in db.query(Branch).order_by(Branch.id)]
    packages = db.query(MembershipType).order_by(MembershipType.id).all()
    trainer_ids = [t.id for t in db.query(Trainer).order_by(Trainer.id)]
    if not branches or not packages:
        print("  skip (run the normal seed first)")
        return 0

    now = datetime.now(timezone.utc)
    members, sales = [], []
    for n in range(existing, target):
        # 30 first names x 50 last names: 1500 different names before one repeats.
        first = FIRST_NAMES[n % len(FIRST_NAMES)]
        last = LAST_NAMES[(n // len(FIRST_NAMES) + n) % len(LAST_NAMES)]
        package = packages[n % len(packages)]
        joined_at = now - timedelta(days=(n * 17) % 360, minutes=n)
        member = Member(
            member_code=f"SEED-{uuid4().hex[:10]}",
            name=f"{first} {last}",
            email=f"{first}.{last}{n}@example.com".lower(),
            phone=f"010 {200000 + n}",
            membership_type=package.name,
            join_date=joined_at.date(),
            branch=branches[n % len(branches)],
            trainer_id=trainer_ids[n % len(trainer_ids)] if trainer_ids else None,
            minutes_left=(package.hours or 0) * 60 * (n * 7 % 101) // 100,
            remarks=MANY_REMARK,
        )
        members.append(member)
        sales.append((package, joined_at))
    db.add_all(members)
    db.flush()
    for member, (package, joined_at) in zip(members, sales):
        member.member_code = make_member_code(member.id)
        member.photo_url = f"https://i.pravatar.cc/150?img={member.id % 70 + 1}"
        db.add(
            Purchase(
                member_id=member.id,
                member_name=member.name,
                member_code=member.member_code,
                package=package.name,
                hours=package.hours,
                bonus_hours=0,
                price=package.price,
                payment_method=("Cash", "KHQR", "Card")[member.id % 3] if package.price > 0 else None,
                branch=member.branch,
                sold_by="Manager",
                purchased_at=joined_at,
            )
        )
    return len(members)


def remove_many(db) -> int:
    ids = select(Member.id).where(Member.remarks == MANY_REMARK)
    for table in (Purchase, Checkin):
        db.query(table).filter(table.member_id.in_(ids)).delete(synchronize_session=False)
    return db.query(Member).filter(Member.remarks == MANY_REMARK).delete(synchronize_session=False)


def main() -> None:
    if "--many" in sys.argv or "--remove-many" in sys.argv:
        with SessionLocal() as db:
            if "--many" in sys.argv:
                print(f"  added {seed_many(db, int(sys.argv[sys.argv.index('--many') + 1]))} member(s)")
            else:
                print(f"  removed {remove_many(db)} member(s)")
            db.commit()
        return

    args = set(sys.argv[1:])
    want_users = "--users" in args or not args
    want_branches = "--branches" in args or not args
    want_memberships = "--memberships" in args or not args
    want_trainers = "--trainers" in args or not args
    want_members = "--members" in args or not args

    with SessionLocal() as db:
        if want_users:
            print("Seeding users ...")
            n = seed_users(db)
            print(f"  inserted {n} user(s)")
        if want_branches:
            print("Seeding branches ...")
            n = seed_branches(db)
            print(f"  inserted {n} branch(es)")
        if want_memberships:
            print("Seeding membership types ...")
            n = seed_membership_types(db)
            print(f"  inserted {n} membership type(s)")
        if want_trainers:
            print("Seeding trainers ...")
            n = seed_trainers(db)
            print(f"  inserted {n} trainer(s)")
        if want_members:
            print("Seeding members ...")
            n = seed_members(db)
            print(f"  inserted {n} member(s)")
        db.commit()
        print("Done.")


if __name__ == "__main__":
    main()
