export type EnglishLevel =
  | 'beginner'
  | 'elementary'
  | 'pre_intermediate'
  | 'intermediate'
  | 'upper_intermediate'
  | 'advanced';

export type SessionLevel = EnglishLevel | 'all_levels';

export type ClubFormat = 'online' | 'offline';

export type ActivityCategory =
  | 'conversation'
  | 'debate'
  | 'public_speaking'
  | 'group_discussion'
  | 'vocabulary'
  | 'fluency'
  | 'speaking_games';

export interface Activity {
  id: string;
  title_uz: string;
  title_en: string;
  description_uz: string;
  description_en: string;
  category: ActivityCategory;
  default_format: ClubFormat;
  target_level: EnglishLevel;
  duration_minutes: number;
  icon_name: string;
  is_active: boolean;
  created_at: string;
}

export type SessionStatus = 'open' | 'full' | 'completed' | 'cancelled';

export interface ClubSession {
  id: string;
  activity_id: string;
  title_uz: string;
  title_en: string;
  format: ClubFormat;
  level: SessionLevel;
  session_date: string; // YYYY-MM-DD
  start_time: string;   // HH:MM
  duration_minutes: number;
  location_or_link: string;
  total_capacity: number;
  reserved_capacity: number;
  available_capacity: number;
  status: SessionStatus;
  created_at: string;
  activity?: Activity;
}

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export type ContactStatus =
  | 'not_contacted'
  | 'contacted_successful'
  | 'contacted_unreachable'
  | 'follow_up_needed';

export interface Application {
  id: string;
  session_id: string;
  student_name: string;
  student_age: number;
  student_phone: string;
  status: ApplicationStatus;
  contact_status: ContactStatus;
  internal_notes?: string;
  created_at: string;
  updated_at: string;
  session?: ClubSession;
}

export type AdminRole = 'superadmin' | 'admin';

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
  last_login_at?: string;
}

export interface AuditLog {
  id: string;
  admin_id: string;
  admin_email: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
  created_at: string;
}

export interface DashboardStats {
  totalApplications: number;
  pendingApplications: number;
  approvedApplications: number;
  rejectedApplications: number;
  activeActivities: number;
  activeSessions: number;
  registeredParticipants: number;
  availableCapacity: number;
}

export interface ClubSettings {
  address_uz: string;
  address_en: string;
  phone: string;
  email: string;
  telegram: string;
  instagram?: string;
}

