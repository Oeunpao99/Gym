# Gym Membership App - Database Schema

Source: backend SQLAlchemy models (Postgres) + legacy SQLite schema (`db.js`)

## Tables

### users

| Column | Type | Constraints |
|---|---|---|
| id | int | PK, auto-increment |
| username | varchar(60) | unique, not null |
| password_hash | varchar(255) | not null |
| name | varchar(120) | not null |
| role | varchar(30) | not null - `Branch Manager` \| `Head Office` \| `CEO` |
| branch | varchar(120) | free text: `Downtown` / `Uptown` / `Head Office` / `All Branches` |

### branches

| Column | Type | Constraints |
|---|---|---|
| id | int | PK, auto-increment |
| code | varchar(20) | unique, not null |
| name | varchar(120) | not null |
| address | varchar(255) | |
| phone | varchar(40) | |

### membership_types

| Column | Type | Constraints |
|---|---|---|
| id | int | PK, auto-increment |
| name | varchar(40) | unique, not null - `1M` \| `3M` \| `6M` \| `1Y` \| `Free` |
| duration_days | int | not null, default 30 |
| price | numeric(10,2) | not null, default 0 |
| description | varchar(255) | |

### promotions

| Column | Type | Constraints |
|---|---|---|
| id | int | PK, auto-increment |
| promotion_code | varchar(40) | unique, not null |
| promotion_name | varchar(120) | not null |
| base_duration_value | int | not null, default 0 |
| base_duration_unit | varchar(10) | not null, default `months` |
| extra_duration_value | int | not null, default 0 |
| extra_duration_unit | varchar(10) | not null, default `days` |
| package_price | numeric(10,2) | |
| applicable_membership_type | varchar(120) | |
| usage_limit | int | not null, default 0 |
| used_count | int | not null, default 0 |
| status | varchar(20) | not null, default `Inactive` - `Active` \| `Inactive` \| `Expired` |
| start_date | date | |
| end_date | date | |

### members

| Column | Type | Constraints |
|---|---|---|
| id | int | PK, auto-increment |
| member_code | varchar(20) | unique, not null (e.g. `PS-0001`) |
| name | varchar(120) | not null |
| email | varchar(160) | |
| phone | varchar(40) | |
| membership_type | varchar(40) | not null - free text, ref `membership_types.name` |
| join_date | date | |
| expiry_date | date | |
| days_left | int | not null, default 0 |
| status | varchar(30) | not null, default `Pending for Approval` - `Active` \| `Pending for Approval` \| `Expire` \| `Renewing` |
| remarks | text | |
| photo_url | text | |
| branch | varchar(120) | free text, NOT a FK |
| promotion_id | int | FK -> `promotions.id` |
| promotion_applied | text | |

### approvals

| Column | Type | Constraints |
|---|---|---|
| id | int | PK, auto-increment |
| member_id | int | FK -> `members.id`, nullable (member may not exist) |
| name | varchar(120) | not null |
| email | varchar(160) | |
| phone | varchar(40) | |
| request_type | varchar(40) | not null, default `New Member` |
| membership_type | varchar(40) | free text, ref `membership_types.name` |
| date | date | |
| branch | varchar(120) | free text, NOT a FK |
| status | varchar(30) | not null, default `Pending for Approval` - `Pending for Approval` \| `Approved` \| `Rejected` |
| photo_url | text | |
| promotion_id | int | FK -> `promotions.id` |
| promotion_applied | text | |

### renewals

| Column | Type | Constraints |
|---|---|---|
| id | int | PK, auto-increment |
| member_id | int | FK -> `members.id`, nullable (member may not exist) |
| member_code | varchar(20) | |
| photo_url | text | |
| request_date | date | |
| processed_date | date | |
| status | varchar(20) | not null, default `Renewing` - `Renewing` \| `Approved` |
| bonus_days | int | default 0 |
| remarks | text | |
| previous_end_date | date | |
| new_end_date | date | |
| promotion_applied | text | |
| promotion_id | int | FK -> `promotions.id` |
| membership_type | varchar(40) | free text, ref `membership_types.name` |
| approved_by | varchar(120) | |
| branch | varchar(120) | free text, NOT a FK |

### checkins

| Column | Type | Constraints |
|---|---|---|
| id | int | PK, auto-increment |
| member_id | int | FK -> `members.id`, nullable (member may not exist) |
| member_code | varchar(20) | |
| scanned_at | datetime (timestamptz) | not null |
| branch | varchar(120) | free text, NOT a FK |
| result | varchar(20) | `allowed` \| `expired` \| `blocked` \| `not_found` |
| notes | text | |

### walkins

| Column | Type | Constraints |
|---|---|---|
| id | int | PK, auto-increment |
| name | varchar(120) | |
| phone | varchar(40) | |
| time | varchar(40) | |
| purpose | varchar(255) | |
| status | varchar(40) | |
| converted | boolean | not null, default false |

### reports

| Column | Type | Constraints |
|---|---|---|
| id | int | PK, auto-increment |
| type | varchar(60) | |
| period_start | date | |
| period_end | date | |
| generated_at | datetime (timestamptz) | |
| data | text | JSON blob |

## Relationships

```
promotions 1 --- * members      (members.promotion_id -> promotions.id)
members    1 --- * approvals    (approvals.member_id -> members.id, nullable)
promotions 1 --- * approvals    (approvals.promotion_id -> promotions.id)
members    1 --- * renewals     (renewals.member_id -> members.id, nullable)
promotions 1 --- * renewals     (renewals.promotion_id -> promotions.id)
members    1 --- * checkins     (checkins.member_id -> members.id, nullable)
```

## Notes / Quirks

- `members.membership_type`, `approvals.membership_type`, `renewals.membership_type`
  reference `membership_types` **semantically** but are stored as free text
  (no FK constraint) - matches the legacy app design.
- `branch` fields on members/approvals/renewals/checkins are free text
  (e.g. `Downtown`, `Front Desk`), NOT foreign keys to `branches`.
- `approvals`, `renewals`, and `checkins` FKs to `members.id` are nullable
  because old rows can reference members that were later deleted; the
  `member_code` text columns preserve history.
- `reports.data` stores generated report payloads as a JSON text blob.
- Legacy SQLite schema (`db.js` / `gym.db`) also contains deprecated
  `promotions.title`, `promotions.discount`, `promotions.applicable`,
  `promotions.usage_count` columns - dropped in the Postgres schema.

## DBML (dbdiagram.io)

See `schema.dbml` in the project root - paste directly at [dbdiagram.io](https://dbdiagram.io).