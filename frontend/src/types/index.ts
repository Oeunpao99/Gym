export type UserRole = 'Management'

export interface User {
  username: string
  name: string
  role: UserRole
  branch: string | null
}

export interface Member {
  id: number
  member_code: string
  name: string
  email: string | null
  phone: string | null
  membership_type: string
  join_date: string | null
  /** Active, Low hours or No hours; worked out from the balance. */
  status: string
  remarks: string | null
  photo_url: string | null
  branch: string | null
  promotion_id: number | null
  promotion_applied: string | null
  trainer_id: number | null
  trainer_name: string | null
  /** Remaining hours in minutes; null means unlimited, negative means time owed. */
  minutes_left: number | null
}

export interface Visit {
  id: number
  member_id: number
  member_name: string
  member_code: string
  photo_url: string | null
  branch: string | null
  checked_in_at: string
  checked_out_at: string | null
  minutes_used: number | null
  minutes_left: number | null
}

export interface VisitLookup {
  member: Member
  open_visit: Visit | null
  can_check_in: boolean
  message: string
}

export interface Trainer {
  id: number
  name: string
  phone: string | null
  email: string | null
  specialty: string | null
  branch: string | null
  hire_date: string | null
  status: string
  photo_url: string | null
  notes: string | null
}

export interface Student {
  member: Member
  /** Paid, Free, No payment yet or Needs to pay. */
  payment_status: string
  total_paid: number
  last_paid_at: string | null
  /** Visits and time while this trainer was theirs. */
  visits: number
  minutes_trained: number
  last_visit_at: string | null
}

export interface TrainerStudents {
  students: Student[]
  /** Includes students who have since left this trainer. */
  minutes_total: number
  minutes_this_month: number
}

export type PaymentMethod = 'Cash' | 'KHQR' | 'Bank transfer' | 'Card'

/** One package sold, which is also its invoice. */
export interface Purchase {
  id: number
  invoice_no: string
  member_id: number | null
  member_name: string
  member_code: string
  package: string
  hours: number | null
  bonus_hours: number
  price: number
  /** Null for free packages and older sales. */
  payment_method: PaymentMethod | null
  promotion: string | null
  branch: string | null
  sold_by: string | null
  purchased_at: string
}

/** Someone who chatted with the Telegram bot. */
export interface Lead {
  id: number
  name: string
  phone: string | null
  telegram_username: string | null
  /** Opens a direct chat with them in Telegram. */
  telegram_link: string
  photo_url: string | null
  bio: string | null
  goal: string | null
  start_when: string | null
  package: string | null
  /** Hot, Warm, Cold or Unfinished; worked out from their answers. */
  rating: string
  /** New, Contacted, Customer or Lost. */
  stage: string
  needs_reply: boolean
  notes: string | null
  member_id: number | null
  created_at: string
  contacted_at: string | null
  converted_at: string | null
}

export interface LeadMessage {
  id: number
  sender: 'lead' | 'bot' | 'staff'
  text: string
  created_at: string
}

export interface LeadDetail extends Lead {
  messages: LeadMessage[]
}

/** One sign-in on one device. */
export interface DeviceSession {
  id: string
  user_name: string
  device_name: string
  ip: string | null
  location: string | null
  created_at: string
  last_seen_at: string
  active: boolean
  /** The device you are using now. */
  current: boolean
  new_device: boolean
  needs_review: boolean
}

export interface BotStatus {
  configured: boolean
  /** True on the live site, where staff connect the bot with a button. */
  hosted: boolean
  connected: boolean
  username: string | null
  error: string | null
}

export interface MembershipType {
  id: number
  name: string
  hours: number | null
  price: number
  description: string | null
}

export interface Branch {
  id: number
  code: string | null
  name: string
  address: string | null
  phone: string | null
}

export interface Promotion {
  id: number
  promotion_code: string | null
  promotion_name: string
  /** Bonus hours. */
  extra_duration_value: number
  package_price: number | null
  applicable_membership_type: string | null
  usage_limit: number
  used_count: number
  status: string
  start_date: string | null
  end_date: string | null
}

export interface Checkin {
  id: number
  member_id: number | null
  member_code: string | null
  scanned_at: string
  branch: string | null
  result: string | null
  notes: string | null
  member_name: string | null
  membership_type: string | null
  status: string | null
  photo_url: string | null
}

export interface MonthlyActivity {
  /** YYYY-MM */
  month: string
  sales: number
  packages_sold: number
  joined: number
}

export interface ReportsSummary {
  date: string
  active_members: number
  low_hours: number
  no_hours: number
  in_gym: number
  checkins_today: number
  sales_today: number
  packages_sold_today: number
  sales_this_month: number
  packages_sold_this_month: number
  by_membership_type: { label: string; count: number }[]
  by_branch: { label: string; count: number }[]
  monthly_activity: MonthlyActivity[]
  recent_checkins: Checkin[]
}

export interface ScanResponse {
  can_scan: boolean
  result: string
  message: string
  scanned_at: string
  scan: Checkin
  member: Member | null
}

export interface TvPayload {
  scan: Checkin | null
  member: Member | null
}
