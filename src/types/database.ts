export type RoleKey =
  | "super_admin"
  | "festival_admin"
  | "stage_manager"
  | "announcer"
  | "team_leader"
  | "judge"
  | "candidate";

export type ItemType = "stage" | "off_stage";
export type EntryKind = "individual" | "group";
export type CheckinStatus = "registered" | "checked_in" | "performed" | "absent";
export type ScheduleStatus = "scheduled" | "live" | "completed" | "postponed";
export type JudgeApprovalStatus =
  | "pending_approval"
  | "approved"
  | "rejected"
  | "expired";

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  domain: string | null;
  modules_json: Record<string, boolean>;
  branding_json: Record<string, string>;
  snapshot_revision?: number;
  is_active: boolean;
  created_at: string;
}

export interface Festival {
  id: string;
  tenant_id: string;
  name: string;
  name_ml?: string | null;
  year: string;
  tagline: string | null;
  tagline_ml: string | null;
  start_at: string;
  end_at: string;
  venue_address: string | null;
  contact_json: Record<string, string>;
  is_active: boolean;
  chest_numbers_locked?: boolean;
}

export interface Profile {
  id: string;
  tenant_id: string;
  role_key: RoleKey;
  username: string | null;
  phone: string | null;
  email: string | null;
  full_name: string;
  team_id?: string | null;
  is_active: boolean;
  must_change_password: boolean;
  created_at?: string;
}

export interface Category {
  id: string;
  tenant_id: string;
  festival_id: string;
  name: string;
  name_ml: string | null;
  name_ar: string | null;
  code: string;
  sort_order: number;
}

export interface CompetitionItem {
  id: string;
  tenant_id: string;
  festival_id: string;
  category_id: string;
  name: string;
  name_ml: string | null;
  name_ar: string | null;
  item_type: ItemType;
  is_group: boolean;
  max_participants: number;
  code: string;
}

export interface Team {
  id: string;
  tenant_id: string;
  festival_id: string;
  name: string;
  name_ml: string | null;
  code: string;
  color_hex: string;
  logo_url: string | null;
}

export interface TeamLeaderAssignment {
  id: string;
  tenant_id: string;
  festival_id: string;
  team_id: string;
  profile_id: string;
  created_at: string;
}

export interface GradeThreshold {
  grade: "A+" | "A" | "B" | "C" | "D";
  min_percent: number;
  points: number;
}

export interface ScoringRule {
  id: string;
  tenant_id: string;
  festival_id: string;
  name: string;
  is_group_rule: boolean;
  position_points_json: Record<string, number>;
  grade_thresholds_json: GradeThreshold[];
  boost_item_ids?: string[];
  boost_multiplier?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ScoringRuleRevision {
  id: string;
  tenant_id: string;
  festival_id: string;
  rule_id: string | null;
  actor_id: string | null;
  reason: string;
  snapshot_json: Record<string, unknown>;
  created_at: string;
}

export interface ScoringCriterion {
  id: string;
  tenant_id: string;
  item_id: string;
  label: string;
  max_marks: number;
  sort_order: number;
}

export interface Candidate {
  id: string;
  tenant_id: string;
  festival_id: string;
  team_id: string;
  category_id: string;
  chest_number: string;
  slug: string;
  full_name: string;
  full_name_ml: string | null;
  full_name_ar: string | null;
  phone: string | null;
  is_terminated: boolean;
}

export interface Entry {
  id: string;
  tenant_id: string;
  festival_id: string;
  item_id: string;
  candidate_id: string | null;
  team_id: string;
  entry_kind: EntryKind;
  group_name: string | null;
  code_letter: string | null;
  checkin_status: CheckinStatus;
  is_verified: boolean;
  created_at?: string;
}

export interface Stage {
  id: string;
  tenant_id: string;
  festival_id: string;
  name: string;
  name_ml: string | null;
  location: string | null;
  capacity: number | null;
}

export interface Schedule {
  id: string;
  tenant_id: string;
  festival_id: string;
  item_id: string;
  stage_id: string;
  day_label: string;
  start_time: string;
  end_time: string;
  status: ScheduleStatus;
  is_locked: boolean;
  topics_json?: string[];
  selected_topic?: string | null;
  code_letters_locked?: boolean;
}

export interface ScheduleConflictsPreview {
  venue_conflicts: Array<{
    schedule_id: string;
    item_name: string;
    stage_name: string;
    start_time: string;
    end_time: string;
  }>;
  candidate_conflicts: Array<{
    candidate_id: string;
    chest_number: string;
    full_name: string;
    conflicting_item: string;
    conflicting_stage: string;
    start_time: string;
    end_time: string;
  }>;
}

export interface PublicScheduleRow {
  schedule_id: string;
  tenant_id: string;
  festival_id: string;
  day_label: string;
  start_time: string;
  end_time: string;
  status: ScheduleStatus;
  item_id: string;
  item_name: string;
  item_name_ml: string | null;
  item_type: ItemType;
  category_id: string;
  category_name: string;
  category_name_ml: string | null;
  stage_id: string;
  stage_name: string;
  stage_name_ml: string | null;
  stage_location: string | null;
}

export interface PublicCandidateSearchRow {
  id: string;
  chest_number: string;
  slug: string;
  full_name: string;
  full_name_ml: string | null;
  full_name_ar: string | null;
  team_name: string;
  team_code: string;
  team_color: string;
  category_name: string;
  category_name_ml?: string | null;
}

export interface PublicCandidateEntry {
  entry_id: string;
  item_id: string;
  item_name: string;
  item_name_ml: string | null;
  item_type: ItemType;
  checkin_status: CheckinStatus;
  stage_name: string | null;
  start_time: string | null;
  schedule_status: ScheduleStatus | null;
}

export interface PublicCandidateDetail {
  candidate: {
    id: string;
    tenant_id: string;
    festival_id: string;
    team_id: string;
    team_name: string;
    team_code: string;
    team_color: string;
    category_id: string;
    category_name: string;
    category_name_ml: string | null;
    chest_number: string;
    slug: string;
    full_name: string;
    full_name_ml: string | null;
    full_name_ar: string | null;
  };
  entries: PublicCandidateEntry[];
  results: PublicResultRow[];
}

export interface PublicLeaderboardRow {
  tenant_id?: string;
  festival_id?: string;
  team_id: string;
  team_name: string;
  team_name_ml: string | null;
  team_code: string;
  color_hex: string;
  total_points: number;
  first_count: number;
  second_count: number;
  third_count: number;
}

export interface PublicResultRow {
  tenant_id: string;
  festival_id: string;
  result_id: string;
  item_id: string;
  item_name: string;
  item_name_ml: string | null;
  item_type: ItemType;
  category_id: string;
  category_name: string;
  category_name_ml: string | null;
  published_at: string;
  candidate_id: string | null;
  candidate_name: string;
  candidate_name_ml: string | null;
  chest_number: string | null;
  team_id: string;
  team_name: string;
  team_code: string;
  team_color: string;
  position: number | null;
  grade: string | null;
  total_marks: number | null;
  points_awarded: number;
}

export interface Judge {
  id: string;
  tenant_id: string;
  festival_id: string;
  full_name: string;
  phone: string | null;
  specialization: string | null;
  profile_id?: string | null;
  created_at?: string;
}

export interface JudgeToken {
  id: string;
  tenant_id: string;
  festival_id: string;
  judge_id: string;
  token_code: string;
  approval_status: JudgeApprovalStatus;
  device_info: string | null;
  expires_at: string;
  created_at?: string;
}

export interface ScheduleJudgeAssignment {
  id: string;
  tenant_id: string;
  schedule_id: string;
  judge_id: string;
  is_submitted: boolean;
  submitted_at: string | null;
}

export interface MarkEntry {
  id: string;
  tenant_id: string;
  schedule_id: string;
  judge_id: string;
  entry_id: string;
  criteria_scores_json: Record<string, number>;
  total_marks: number;
  is_locked: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ResultHeader {
  id: string;
  tenant_id: string;
  festival_id: string;
  item_id: string;
  schedule_id: string | null;
  is_published: boolean;
  published_at: string | null;
  published_by: string | null;
  created_at?: string;
}

export interface ResultEntry {
  id: string;
  tenant_id: string;
  result_id: string;
  entry_id: string | null;
  candidate_id: string | null;
  team_id: string;
  position: number | null;
  grade: "A+" | "A" | "B" | "C" | "D" | null;
  total_marks: number | null;
  points_awarded: number;
}

export interface GraceMark {
  id: string;
  tenant_id: string;
  festival_id: string;
  team_id: string;
  candidate_id: string | null;
  reason: string;
  points: number;
  status: "draft" | "submitted";
  submitted_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CandidateTransferLog {
  id: string;
  tenant_id: string;
  festival_id: string;
  actor_id: string | null;
  from_team_id: string | null;
  to_team_id: string;
  candidate_snapshots: Array<{
    id: string;
    previous_team_id: string;
    full_name: string;
    chest_number: string;
  }>;
  reason: string;
  rolled_back: boolean;
  rolled_back_at: string | null;
  created_at: string;
}

export interface GalleryItem {
  id: string;
  tenant_id: string;
  festival_id: string;
  schedule_id: string | null;
  day_label: string | null;
  title: string;
  title_ml: string | null;
  object_key: string;
  public_url: string;
  thumbnail_url: string | null;
  fingerprint_hash: string | null;
  is_public: boolean;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  tenant_id: string;
  festival_id: string;
  target_role: string | null;
  candidate_slug: string | null;
  title: string;
  body: string;
  priority: "normal" | "urgent";
  created_at: string;
}

export interface SystemEvent {
  id: string;
  tenant_id: string;
  actor_id: string | null;
  event_type: string;
  payload_json: Record<string, unknown>;
  created_at: string;
}

export interface JudgeTokenStatusResult {
  id: string;
  tenant_id: string;
  festival_id: string;
  judge_id: string;
  judge_name: string | null;
  token_code: string;
  approval_status: JudgeApprovalStatus;
  expires_at: string;
}

export interface JudgeWorkspace {
  token?: {
    id: string;
    token_code: string;
    approval_status: JudgeApprovalStatus;
    expires_at: string;
  };
  judge: {
    id: string;
    tenant_id: string;
    festival_id: string;
    full_name: string;
    specialization: string | null;
  };
  assignments: Array<{
    assignment_id: string;
    schedule_id: string;
    day_label: string;
    start_time: string;
    end_time: string;
    status: ScheduleStatus;
    is_submitted: boolean;
    submitted_at: string | null;
    item_id: string;
    item_name: string;
    item_name_ml: string | null;
    item_code: string;
    is_group: boolean;
    category_name: string;
    stage_name: string;
  }>;
  criteria: ScoringCriterion[];
  entries: Array<{
    id: string;
    item_id: string;
    entry_kind: EntryKind;
    code_letter: string | null;
    checkin_status: CheckinStatus;
  }>;
  marks: MarkEntry[];
}
