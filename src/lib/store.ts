import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import {
  Activity,
  ClubSession,
  Application,
  AdminUser,
  AuditLog,
  DashboardStats,
  ClubFormat,
  SessionLevel,
  ContactStatus,
  ApplicationStatus,
  ClubSettings,
} from '@/types';

// Simple in-process Mutex to serialize atomic transactions
class Mutex {
  private queue: Array<() => void> = [];
  private locked = false;

  async acquire(): Promise<() => void> {
    return new Promise((resolve) => {
      const run = () => {
        this.locked = true;
        resolve(() => {
          this.locked = false;
          const next = this.queue.shift();
          if (next) next();
        });
      };

      if (this.locked) {
        this.queue.push(run);
      } else {
        run();
      }
    });
  }
}

const dbMutex = new Mutex();

interface DatabaseSchema {
  activities: Activity[];
  sessions: (ClubSession & { reserved_capacity: number })[];
  applications: (Application & { seat_released?: boolean })[];
  admins: (AdminUser & { passwordHash: string })[];
  auditLogs: AuditLog[];
  settings: ClubSettings;
}

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'easy-learn-club')
  : path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'club_data.json');
const DATABASE_STATE_ID = 'main';
const databaseRevisions = new WeakMap<DatabaseSchema, number>();

function getSupabaseAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Subscribers for real-time events (SSE)
type EventCallback = (event: { type: string; payload: any; timestamp: string }) => void;
const subscribers = new Set<EventCallback>();

export function subscribeToRealtimeEvents(cb: EventCallback) {
  subscribers.add(cb);
  return () => {
    subscribers.delete(cb);
  };
}

export function broadcastRealtimeEvent(type: string, payload: any) {
  const event = {
    type,
    payload,
    timestamp: new Date().toISOString(),
  };
  subscribers.forEach((cb) => {
    try {
      cb(event);
    } catch (e) {
      console.error('Error dispatching realtime event:', e);
    }
  });
}

function getInitialData(): DatabaseSchema {
  const activities: Activity[] = [
    {
      id: 'act-1',
      title_uz: 'Kunlik Erkin Muloqot va Fluency',
      title_en: 'Daily Spontaneous Conversations & Fluency',
      description_uz: 'Oddiy va tabiiy muloqot orqali so\'z boyligini amaliyotga tatbiq etish va nutqiy to\'siqlarni yengish.',
      description_en: 'Break speaking barriers through natural daily topics, guided prompts, and fluid conversational drills.',
      category: 'conversation',
      default_format: 'offline',
      target_level: 'intermediate',
      duration_minutes: 90,
      icon_name: 'MessageCircle',
      is_active: true,
      created_at: new Date().toISOString(),
    },
    {
      id: 'act-2',
      title_uz: 'Akademik Debatlar va Bahs-Munozara',
      title_en: 'Academic Debates & Critical Discourse',
      description_uz: 'Murakkab ijtimoiy va global mavzularda o\'z pozitsiyasini dalillar bilan ingliz tilida himoya qilish.',
      description_en: 'Develop argumentation, rebuttal techniques, and persuasive speech on modern global issues.',
      category: 'debate',
      default_format: 'offline',
      target_level: 'upper_intermediate',
      duration_minutes: 90,
      icon_name: 'Award',
      is_active: true,
      created_at: new Date().toISOString(),
    },
    {
      id: 'act-3',
      title_uz: 'Notiqlik va Omma Oldida Taqdimot',
      title_en: 'Public Speaking & Executive Pitching',
      description_uz: 'Tana tili, ovoz tembri, auditoriya diqqatini jalb qilish va ta\'sirchan hikoya (storytelling) san\'ati.',
      description_en: 'Master stage presence, storytelling frameworks, vocal projection, and audience retention.',
      category: 'public_speaking',
      default_format: 'online',
      target_level: 'advanced',
      duration_minutes: 90,
      icon_name: 'Mic',
      is_active: true,
      created_at: new Date().toISOString(),
    },
    {
      id: 'act-4',
      title_uz: 'Boshlang\'ich So\'zlashuv Mashqlari',
      title_en: 'Foundational Speaking for Beginners',
      description_uz: 'A1-A2 darajadagi qatnashchilar uchun sodda iboralar, dialoglar va o\'zini tanishtirish mashqlari.',
      description_en: 'Gentle and encouraging introductory speaking drills, essential sentence patterns, and everyday phrases.',
      category: 'vocabulary',
      default_format: 'online',
      target_level: 'beginner',
      duration_minutes: 75,
      icon_name: 'Compass',
      is_active: true,
      created_at: new Date().toISOString(),
    },
    {
      id: 'act-5',
      title_uz: 'Interaktiv Speaking O\'yinlari va Kvestlar',
      title_en: 'Interactive Speaking Games & Roleplay',
      description_uz: 'Mafia, Taboo, 20 Questions va rolli o\'yinlar yordamida tezkor fikrlash va noan\'anaviy javob qaytarish.',
      description_en: 'High-energy communicative board games, mystery simulations, and improv roleplays.',
      category: 'speaking_games',
      default_format: 'offline',
      target_level: 'pre_intermediate',
      duration_minutes: 90,
      icon_name: 'Gamepad2',
      is_active: true,
      created_at: new Date().toISOString(),
    },
  ];

  const sessions: (ClubSession & { reserved_capacity: number })[] = [
    {
      id: 'sess-101',
      activity_id: 'act-1',
      title_uz: 'Erkin Muloqot: Kelajak Kasblari va Sun\'iy Intellekt',
      title_en: 'Daily Conversation: Future Careers & AI Transformation',
      format: 'offline',
      level: 'intermediate',
      session_date: '2026-11-28',
      start_time: '18:30',
      duration_minutes: 90,
      location_or_link: 'FDTU 1-son akademik litsey',
      total_capacity: 15,
      reserved_capacity: 12,
      available_capacity: 3,
      status: 'open',
      created_at: new Date().toISOString(),
    },
    {
      id: 'sess-102',
      activity_id: 'act-2',
      title_uz: 'Debat: Global Isish va Texnologik Javobgarlik',
      title_en: 'Debate: Global Climate Policy vs Economic Acceleration',
      format: 'offline',
      level: 'upper_intermediate',
      session_date: '2026-11-29',
      start_time: '16:00',
      duration_minutes: 90,
      location_or_link: 'FDTU 1-son akademik litsey',
      total_capacity: 12,
      reserved_capacity: 11,
      available_capacity: 1, // Only 1 left! Demonstrates high demand
      status: 'open',
      created_at: new Date().toISOString(),
    },
    {
      id: 'sess-103',
      activity_id: 'act-3',
      title_uz: 'Online Masterclass: TED-Style Public Presentation',
      title_en: 'Online Masterclass: TED-Style Public Presentation',
      format: 'online',
      level: 'advanced',
      session_date: '2026-11-30',
      start_time: '20:00',
      duration_minutes: 90,
      location_or_link: 'Google Meet (Link will be sent to confirmed participants)',
      total_capacity: 20,
      reserved_capacity: 20, // Full session example!
      available_capacity: 0,
      status: 'full',
      created_at: new Date().toISOString(),
    },
    {
      id: 'sess-104',
      activity_id: 'act-4',
      title_uz: 'Beginner Conversation: Daily Life & Traveling Essentials',
      title_en: 'Beginner Conversation: Daily Life & Traveling Essentials',
      format: 'online',
      level: 'beginner',
      session_date: '2026-12-01',
      start_time: '19:00',
      duration_minutes: 75,
      location_or_link: 'Google Meet',
      total_capacity: 16,
      reserved_capacity: 6,
      available_capacity: 10,
      status: 'open',
      created_at: new Date().toISOString(),
    },
    {
      id: 'sess-105',
      activity_id: 'act-5',
      title_uz: 'Weekend Speaking Fun: Board Games & Mystery Night',
      title_en: 'Weekend Speaking Fun: Board Games & Mystery Night',
      format: 'offline',
      level: 'pre_intermediate',
      session_date: '2026-12-02',
      start_time: '17:00',
      duration_minutes: 90,
      location_or_link: 'FDTU 1-son akademik litsey',
      total_capacity: 18,
      reserved_capacity: 14,
      available_capacity: 4,
      status: 'open',
      created_at: new Date().toISOString(),
    },
  ];

  const applications: (Application & { seat_released?: boolean })[] = [
    {
      id: 'app-seed-1',
      session_id: 'sess-101',
      student_name: 'Anvar Toshpulatov',
      student_age: 22,
      student_phone: '+998 90 123 45 67',
      status: 'approved',
      contact_status: 'contacted_successful',
      internal_notes: 'Qatnashishi tasdiqlandi. Telegram orqali manzil yuborildi.',
      created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
      updated_at: new Date(Date.now() - 3600000 * 20).toISOString(),
      seat_released: false,
    },
    {
      id: 'app-seed-2',
      session_id: 'sess-102',
      student_name: 'Madina Karimova',
      student_age: 20,
      student_phone: '+998 93 987 65 43',
      status: 'pending',
      contact_status: 'not_contacted',
      created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
      updated_at: new Date(Date.now() - 3600000 * 5).toISOString(),
      seat_released: false,
    },
    {
      id: 'app-seed-3',
      session_id: 'sess-103',
      student_name: 'Bobur Mirzayev',
      student_age: 25,
      student_phone: '+998 97 555 12 34',
      status: 'approved',
      contact_status: 'contacted_successful',
      internal_notes: 'Online havola yuborildi.',
      created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
      updated_at: new Date(Date.now() - 3600000 * 40).toISOString(),
      seat_released: false,
    },
  ];

  const admins: (AdminUser & { passwordHash: string })[] = [
    {
      id: 'admin-super-1',
      email: process.env.SUPERADMIN_EMAIL || 'superadmin@easylearn.club',
      full_name: process.env.SUPERADMIN_NAME || 'Chief Administrator',
      role: 'superadmin',
      is_active: true,
      created_at: new Date().toISOString(),
      last_login_at: new Date().toISOString(),
      passwordHash: process.env.SUPERADMIN_PASSWORD || '',
    },
    {
      id: 'admin-regular-1',
      email: process.env.ADMIN_EMAIL || 'admin@easylearn.club',
      full_name: process.env.ADMIN_NAME || 'Club Coordinator',
      role: 'admin',
      is_active: true,
      created_at: new Date().toISOString(),
      last_login_at: new Date().toISOString(),
      passwordHash: process.env.ADMIN_PASSWORD || '',
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'log-1',
      admin_id: 'system',
      admin_email: 'system@easylearn.club',
      action: 'SYSTEM_BOOTSTRAP',
      entity_type: 'platform',
      entity_id: 'easy-learn-club',
      details: 'Initial system bootstrap with capacity locks and security rules.',
      created_at: new Date().toISOString(),
    },
  ];

  const settings: ClubSettings = {
    address_uz: "Farg'ona shahri, FDTU 1-son akademik litsey",
    address_en: 'FDTU No. 1 Academic Lyceum, Fergana, Uzbekistan',
    phone: "+998 71 200 45 45",
    email: "info@easylearn.club",
    telegram: "@easylearn_club",
    instagram: "@easylearn_club",
  };

  return {
    activities,
    sessions,
    applications,
    admins,
    auditLogs,
    settings,
  };
}

function normalizeDatabase(data: DatabaseSchema): DatabaseSchema {
  if (!data.settings) {
    data.settings = {
      address_uz: "Farg'ona shahri, FDTU 1-son akademik litsey",
      address_en: 'FDTU No. 1 Academic Lyceum, Fergana, Uzbekistan',
      phone: '+998 71 200 45 45',
      email: 'info@easylearn.club',
      telegram: '@easylearn_club',
      instagram: '@easylearn_club',
    };
  }
  data.sessions.forEach((session) => {
    session.available_capacity = Math.max(0, session.total_capacity - session.reserved_capacity);
    if (session.reserved_capacity >= session.total_capacity) session.status = 'full';
  });
  return data;
}

async function loadDatabase(): Promise<DatabaseSchema> {
  const supabase = getSupabaseAdminClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('app_state')
      .select('state, revision')
      .eq('id', DATABASE_STATE_ID)
      .maybeSingle();
    if (error) throw new Error(`Could not load database state: ${error.message}`);
    if (data) {
      const state = normalizeDatabase(data.state as DatabaseSchema);
      databaseRevisions.set(state, data.revision);
      return state;
    }

    const initial = getInitialData();
    const { error: insertError } = await supabase.from('app_state').insert({
      id: DATABASE_STATE_ID,
      state: initial,
      revision: 0,
    });
    if (insertError && insertError.code !== '23505') {
      throw new Error(`Could not initialize database state: ${insertError.message}`);
    }
    if (insertError?.code === '23505') return loadDatabase();
    databaseRevisions.set(initial, 0);
    return initial;
  }

  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DB_FILE)) {
      const initial = getInitialData();
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    return normalizeDatabase(JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) as DatabaseSchema);
  } catch (error) {
    if (process.env.VERCEL) {
      throw new Error(
        'Temporary storage is unavailable. Configure Supabase to keep club data between requests.'
      );
    }
    console.error('Error loading local database file, falling back to initial seed:', error);
    return getInitialData();
  }
}

async function saveDatabase(data: DatabaseSchema): Promise<void> {
  data.sessions.forEach((session) => {
    session.available_capacity = Math.max(0, session.total_capacity - session.reserved_capacity);
    if (session.reserved_capacity >= session.total_capacity) {
      session.status = 'full';
    } else if (session.status === 'full') {
      session.status = 'open';
    }
  });

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    const revision = databaseRevisions.get(data);
    if (revision === undefined) throw new Error('Database revision is missing; reload and retry.');
    const { data: updated, error } = await supabase
      .from('app_state')
      .update({ state: data, revision: revision + 1, updated_at: new Date().toISOString() })
      .eq('id', DATABASE_STATE_ID)
      .eq('revision', revision)
      .select('revision')
      .maybeSingle();
    if (error) throw new Error(`Could not save database state: ${error.message}`);
    if (!updated) throw new Error('DATABASE_CONFLICT: Data changed; reload and retry.');
    databaseRevisions.set(data, updated.revision);
    return;
  }

  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// ==============================================================================
// PUBLIC STORE API WITH MUTEX TRANSACTION LOCKS
// ==============================================================================

export async function getActivities(): Promise<Activity[]> {
  const db = await loadDatabase();
  return db.activities.filter((a) => a.is_active);
}

export async function getSessions(filters?: {
  format?: ClubFormat;
  level?: SessionLevel;
  status?: string;
}): Promise<ClubSession[]> {
  const db = await loadDatabase();
  let list = db.sessions.map((s) => ({
    ...s,
    available_capacity: Math.max(0, s.total_capacity - s.reserved_capacity),
    activity: db.activities.find((a) => a.id === s.activity_id),
  }));

  if (filters?.format) {
    list = list.filter((s) => s.format === filters.format);
  }
  if (filters?.level) {
    if (filters.level !== 'all_levels') {
      list = list.filter((s) => s.level === filters.level);
    }
  }
  if (filters?.status) {
    list = list.filter((s) => s.status === filters.status);
  }

  return list;
}

export async function getSessionById(id: string): Promise<ClubSession | null> {
  const db = await loadDatabase();
  const session = db.sessions.find((s) => s.id === id);
  if (!session) return null;
  return {
    ...session,
    available_capacity: Math.max(0, session.total_capacity - session.reserved_capacity),
    activity: db.activities.find((a) => a.id === session.activity_id),
  };
}

// ------------------------------------------------------------------------------
// CRITICAL: ATOMIC SESSION SEAT RESERVATION
// ------------------------------------------------------------------------------
export async function atomicReserveSeat(params: {
  sessionId: string;
  studentName: string;
  studentAge: number;
  studentPhone: string;
}): Promise<{ application: Application; session: ClubSession }> {
  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    const sessionIndex = db.sessions.findIndex((s) => s.id === params.sessionId);
    if (sessionIndex === -1) {
      throw new Error('SESSION_NOT_FOUND');
    }

    const session = db.sessions[sessionIndex];

    // Check capacity atomically under mutex
    if (session.reserved_capacity >= session.total_capacity || session.status === 'full') {
      session.status = 'full';
      await saveDatabase(db);
      throw new Error('CAPACITY_FULL');
    }

    // Atomically reserve seat
    session.reserved_capacity += 1;
    if (session.reserved_capacity >= session.total_capacity) {
      session.status = 'full';
    }
    session.available_capacity = Math.max(0, session.total_capacity - session.reserved_capacity);

    const applicationId = `app-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newApplication: Application & { seat_released: boolean } = {
      id: applicationId,
      session_id: session.id,
      student_name: params.studentName,
      student_age: params.studentAge,
      student_phone: params.studentPhone,
      status: 'pending',
      contact_status: 'not_contacted',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      seat_released: false,
    };

    db.applications.unshift(newApplication);

    // Add audit log
    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: 'public_student',
      admin_email: 'student_registration',
      action: 'ATOMIC_SEAT_RESERVED',
      entity_type: 'application',
      entity_id: applicationId,
      details: JSON.stringify({
        sessionId: session.id,
        reservedNow: session.reserved_capacity,
        totalCapacity: session.total_capacity,
      }),
      created_at: new Date().toISOString(),
    });

    await saveDatabase(db);

    const fullSession = {
      ...session,
      activity: db.activities.find((a) => a.id === session.activity_id),
    };

    const fullApplication = {
      ...newApplication,
      session: fullSession,
    };

    // Broadcast realtime event to all connected admin dashboards
    broadcastRealtimeEvent('APPLICATION_CREATED', {
      application: fullApplication,
      session: fullSession,
    });

    return {
      application: fullApplication,
      session: fullSession,
    };
  } finally {
    release();
  }
}

// ------------------------------------------------------------------------------
// CRITICAL: ATOMIC APPLICATION REJECTION & SEAT RELEASE (ONCE AND ONLY ONCE)
// ------------------------------------------------------------------------------
export async function atomicRejectApplication(
  applicationId: string,
  adminUser: { id: string; email: string; role: string },
  reason?: string
): Promise<Application> {
  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    const appIndex = db.applications.findIndex((a) => a.id === applicationId);
    if (appIndex === -1) {
      throw new Error('APPLICATION_NOT_FOUND');
    }

    const app = db.applications[appIndex];
    const sessionIndex = db.sessions.findIndex((s) => s.id === app.session_id);
    const session = sessionIndex !== -1 ? db.sessions[sessionIndex] : null;

    // Idempotency check: if seat was already released, do not double-release
    if (!app.seat_released && session) {
      session.reserved_capacity = Math.max(0, session.reserved_capacity - 1);
      if (session.reserved_capacity < session.total_capacity && session.status === 'full') {
        session.status = 'open';
      }
      session.available_capacity = Math.max(0, session.total_capacity - session.reserved_capacity);
      app.seat_released = true;
    }

    app.status = 'rejected';
    app.updated_at = new Date().toISOString();
    if (reason) {
      app.internal_notes = app.internal_notes
        ? `${app.internal_notes}\n[Rejection Note]: ${reason}`
        : `[Rejection Note]: ${reason}`;
    }

    // Audit log
    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: adminUser.id,
      admin_email: adminUser.email,
      action: 'APPLICATION_REJECTED_SEAT_RELEASED',
      entity_type: 'application',
      entity_id: applicationId,
      details: JSON.stringify({
        sessionId: app.session_id,
        seatReleased: true,
        reason: reason || 'Not specified',
        newReservedCapacity: session?.reserved_capacity,
      }),
      created_at: new Date().toISOString(),
    });

    await saveDatabase(db);

    const fullApp = {
      ...app,
      session: session ? { ...session, activity: db.activities.find((a) => a.id === session.activity_id) } : undefined,
    };

    broadcastRealtimeEvent('APPLICATION_UPDATED', {
      application: fullApp,
      session,
    });

    return fullApp;
  } finally {
    release();
  }
}

// ------------------------------------------------------------------------------
// ATOMIC APPLICATION APPROVAL (KEEPS SEAT RESERVED)
// ------------------------------------------------------------------------------
export async function atomicApproveApplication(
  applicationId: string,
  adminUser: { id: string; email: string; role: string }
): Promise<Application> {
  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    const appIndex = db.applications.findIndex((a) => a.id === applicationId);
    if (appIndex === -1) {
      throw new Error('APPLICATION_NOT_FOUND');
    }

    const app = db.applications[appIndex];
    app.status = 'approved';
    app.updated_at = new Date().toISOString();

    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: adminUser.id,
      admin_email: adminUser.email,
      action: 'APPLICATION_APPROVED',
      entity_type: 'application',
      entity_id: applicationId,
      details: JSON.stringify({
        sessionId: app.session_id,
        seatKept: true,
      }),
      created_at: new Date().toISOString(),
    });

    await saveDatabase(db);

    const session = db.sessions.find((s) => s.id === app.session_id);
    const fullApp = {
      ...app,
      session: session ? { ...session, activity: db.activities.find((a) => a.id === session.activity_id) } : undefined,
    };

    broadcastRealtimeEvent('APPLICATION_UPDATED', {
      application: fullApp,
      session,
    });

    return fullApp;
  } finally {
    release();
  }
}

// ------------------------------------------------------------------------------
// CONTACT WORKFLOW: UPDATE OUTCOME & STAFF NOTES
// ------------------------------------------------------------------------------
export async function updateContactStatus(params: {
  applicationId: string;
  contactStatus: ContactStatus;
  internalNotes?: string;
  adminUser: { id: string; email: string; role: string };
}): Promise<Application> {
  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    const appIndex = db.applications.findIndex((a) => a.id === params.applicationId);
    if (appIndex === -1) {
      throw new Error('APPLICATION_NOT_FOUND');
    }

    const app = db.applications[appIndex];
    app.contact_status = params.contactStatus;
    if (params.internalNotes !== undefined) {
      app.internal_notes = params.internalNotes;
    }
    app.updated_at = new Date().toISOString();

    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: params.adminUser.id,
      admin_email: params.adminUser.email,
      action: 'CONTACT_OUTCOME_LOGGED',
      entity_type: 'application',
      entity_id: params.applicationId,
      details: JSON.stringify({
        newContactStatus: params.contactStatus,
        notes: params.internalNotes,
      }),
      created_at: new Date().toISOString(),
    });

    await saveDatabase(db);

    const session = db.sessions.find((s) => s.id === app.session_id);
    const fullApp = {
      ...app,
      session: session ? { ...session, activity: db.activities.find((a) => a.id === session.activity_id) } : undefined,
    };

    broadcastRealtimeEvent('APPLICATION_UPDATED', {
      application: fullApp,
    });

    return fullApp;
  } finally {
    release();
  }
}

// ------------------------------------------------------------------------------
// APPLICATIONS QUERY & SEARCH
// ------------------------------------------------------------------------------
export async function getApplications(filters?: {
  search?: string;
  status?: ApplicationStatus;
  sessionId?: string;
  page?: number;
  limit?: number;
}): Promise<{ applications: Application[]; total: number }> {
  const db = await loadDatabase();
  let list = db.applications.map((app) => {
    const session = db.sessions.find((s) => s.id === app.session_id);
    return {
      ...app,
      session: session
        ? {
            ...session,
            activity: db.activities.find((a) => a.id === session.activity_id),
          }
        : undefined,
    };
  });

  if (filters?.search) {
    const q = filters.search.toLowerCase().trim();
    list = list.filter(
      (app) =>
        app.student_name.toLowerCase().includes(q) ||
        app.student_phone.replace(/\s+/g, '').includes(q.replace(/\s+/g, ''))
    );
  }

  if (filters?.status) {
    list = list.filter((app) => app.status === filters.status);
  }

  if (filters?.sessionId) {
    list = list.filter((app) => app.session_id === filters.sessionId);
  }

  // Sort newest first
  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const total = list.length;
  const page = filters?.page || 1;
  const limit = filters?.limit || 50;
  const start = (page - 1) * limit;
  const paginated = list.slice(start, start + limit);

  return { applications: paginated, total };
}

export async function deleteApplication(
  applicationId: string,
  operatorUser: { id: string; email: string; role: string }
): Promise<void> {
  if (operatorUser.role !== 'superadmin') {
    throw new Error('FORBIDDEN: Only Superadmin can delete application history');
  }

  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    const index = db.applications.findIndex((application) => application.id === applicationId);
    if (index === -1) throw new Error('APPLICATION_NOT_FOUND');

    const [application] = db.applications.splice(index, 1);
    if (!application.seat_released) {
      const session = db.sessions.find((item) => item.id === application.session_id);
      if (session) {
        session.reserved_capacity = Math.max(0, session.reserved_capacity - 1);
        session.available_capacity = Math.max(0, session.total_capacity - session.reserved_capacity);
        if (session.status === 'full' && session.reserved_capacity < session.total_capacity) {
          session.status = 'open';
        }
      }
    }

    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: operatorUser.id,
      admin_email: operatorUser.email,
      action: 'APPLICATION_DELETED',
      entity_type: 'application',
      entity_id: applicationId,
      details: JSON.stringify({ sessionId: application.session_id, seatReleased: !application.seat_released }),
      created_at: new Date().toISOString(),
    });

    await saveDatabase(db);
    broadcastRealtimeEvent('APPLICATION_DELETED', { applicationId, sessionId: application.session_id });
  } finally {
    release();
  }
}

export async function clearApplicationHistory(
  operatorUser: { id: string; email: string; role: string }
): Promise<number> {
  if (operatorUser.role !== 'superadmin') {
    throw new Error('FORBIDDEN: Only Superadmin can delete application history');
  }

  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    const deletedCount = db.applications.length;
    if (deletedCount === 0) return 0;

    const releasedBySession = new Map<string, number>();
    db.applications.forEach((application) => {
      if (!application.seat_released) {
        releasedBySession.set(application.session_id, (releasedBySession.get(application.session_id) || 0) + 1);
      }
    });
    db.sessions.forEach((session) => {
      const released = releasedBySession.get(session.id) || 0;
      session.reserved_capacity = Math.max(0, session.reserved_capacity - released);
      session.available_capacity = Math.max(0, session.total_capacity - session.reserved_capacity);
      if (session.status === 'full' && session.reserved_capacity < session.total_capacity) session.status = 'open';
    });
    db.applications = [];
    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: operatorUser.id,
      admin_email: operatorUser.email,
      action: 'APPLICATION_HISTORY_CLEARED',
      entity_type: 'application',
      entity_id: 'all',
      details: JSON.stringify({ deletedCount }),
      created_at: new Date().toISOString(),
    });

    await saveDatabase(db);
    broadcastRealtimeEvent('APPLICATION_DELETED', { all: true, deletedCount });
    return deletedCount;
  } finally {
    release();
  }
}

// ------------------------------------------------------------------------------
// DASHBOARD STATS
// ------------------------------------------------------------------------------
export async function getDashboardStats(): Promise<DashboardStats> {
  const db = await loadDatabase();
  const totalApplications = db.applications.length;
  const pendingApplications = db.applications.filter((a) => a.status === 'pending').length;
  const approvedApplications = db.applications.filter((a) => a.status === 'approved').length;
  const rejectedApplications = db.applications.filter((a) => a.status === 'rejected').length;

  const activeActivities = db.activities.filter((a) => a.is_active).length;
  const activeSessions = db.sessions.filter((s) => s.status !== 'cancelled').length;

  let registeredParticipants = 0;
  let availableCapacity = 0;
  db.sessions.forEach((s) => {
    registeredParticipants += s.reserved_capacity;
    availableCapacity += Math.max(0, s.total_capacity - s.reserved_capacity);
  });

  return {
    totalApplications,
    pendingApplications,
    approvedApplications,
    rejectedApplications,
    activeActivities,
    activeSessions,
    registeredParticipants,
    availableCapacity,
  };
}

// ------------------------------------------------------------------------------
// AUDIT LOGS (SUPERADMIN ONLY)
// ------------------------------------------------------------------------------
export async function getAuditLogs(): Promise<AuditLog[]> {
  const db = await loadDatabase();
  return db.auditLogs.slice(0, 100);
}

// ------------------------------------------------------------------------------
// ADMIN AUTH & MANAGEMENT (SUPERADMIN PRIVILEGES)
// ------------------------------------------------------------------------------
export async function verifyAdminCredentials(
  email: string,
  passwordAttempt: string
): Promise<AdminUser | null> {
  const db = await loadDatabase();
  const admin = db.admins.find(
    (a) => a.email.toLowerCase() === email.toLowerCase() && a.is_active
  );
  if (!admin) return null;
  if (admin.passwordHash !== passwordAttempt) return null;

  // Update last login
  admin.last_login_at = new Date().toISOString();
  await saveDatabase(db);

  return {
    id: admin.id,
    email: admin.email,
    full_name: admin.full_name,
    role: admin.role,
    is_active: admin.is_active,
    created_at: admin.created_at,
    last_login_at: admin.last_login_at,
  };
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const db = await loadDatabase();
  return db.admins.map(({ passwordHash, ...rest }) => rest);
}

export async function isAdminSessionActive(adminId: string): Promise<boolean> {
  const db = await loadDatabase();
  return db.admins.some((admin) => admin.id === adminId && admin.is_active);
}

export async function toggleAdminStatus(
  targetAdminId: string,
  operatorUser: { id: string; role: string; email: string }
): Promise<AdminUser> {
  if (operatorUser.role !== 'superadmin') {
    throw new Error('FORBIDDEN: Only Superadmin can modify admin accounts');
  }

  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    const admin = db.admins.find((a) => a.id === targetAdminId);
    if (!admin) {
      throw new Error('Admin user not found');
    }

    if (admin.role === 'superadmin') {
      throw new Error('FORBIDDEN: Cannot deactivate a Superadmin account');
    }

    admin.is_active = !admin.is_active;

    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: operatorUser.id,
      admin_email: operatorUser.email,
      action: 'ADMIN_STATUS_TOGGLED',
      entity_type: 'admin_user',
      entity_id: targetAdminId,
      details: JSON.stringify({ newStatus: admin.is_active }),
      created_at: new Date().toISOString(),
    });

    await saveDatabase(db);
    const { passwordHash, ...safeUser } = admin;
    return safeUser;
  } finally {
    release();
  }
}

export async function deleteAdminUser(
  targetAdminId: string,
  operatorUser: { id: string; role: string; email: string }
): Promise<void> {
  if (operatorUser.role !== 'superadmin') {
    throw new Error('FORBIDDEN: Only Superadmin can delete admin accounts');
  }

  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    const index = db.admins.findIndex((admin) => admin.id === targetAdminId);
    if (index === -1) throw new Error('Admin user not found');
    const target = db.admins[index];
    if (target.role === 'superadmin' || target.id === operatorUser.id) {
      throw new Error('FORBIDDEN: Superadmin accounts cannot be deleted');
    }
    db.admins.splice(index, 1);
    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: operatorUser.id,
      admin_email: operatorUser.email,
      action: 'ADMIN_USER_DELETED',
      entity_type: 'admin_user',
      entity_id: targetAdminId,
      details: JSON.stringify({ email: target.email }),
      created_at: new Date().toISOString(),
    });
    await saveDatabase(db);
  } finally {
    release();
  }
}

export async function createAdminUser(
  data: { email: string; fullName: string; role: 'admin'; password: string },
  operatorUser: { id: string; role: string; email: string }
): Promise<AdminUser> {
  if (operatorUser.role !== 'superadmin') {
    throw new Error('FORBIDDEN: Only Superadmin can create admin accounts');
  }

  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    if (db.admins.some((a) => a.email.toLowerCase() === data.email.toLowerCase())) {
      throw new Error('An administrator with this email already exists');
    }

    const newAdmin: AdminUser & { passwordHash: string } = {
      id: `admin-${Date.now()}`,
      email: data.email,
      full_name: data.fullName,
      role: 'admin',
      is_active: true,
      created_at: new Date().toISOString(),
      passwordHash: data.password,
    };

    db.admins.push(newAdmin);

    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: operatorUser.id,
      admin_email: operatorUser.email,
      action: 'ADMIN_USER_PROVISIONED',
      entity_type: 'admin_user',
      entity_id: newAdmin.id,
      details: JSON.stringify({ email: data.email, role: 'admin' }),
      created_at: new Date().toISOString(),
    });

    await saveDatabase(db);
    const { passwordHash, ...safeUser } = newAdmin;
    return safeUser;
  } finally {
    release();
  }
}

export async function createSession(
  data: {
    activityId: string;
    titleUz: string;
    titleEn: string;
    format: ClubFormat;
    level: SessionLevel;
    sessionDate: string;
    startTime: string;
    durationMinutes: number;
    locationOrLink: string;
    totalCapacity: number;
  },
  operatorUser: { id: string; role: string; email: string }
): Promise<ClubSession> {
  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    const newSession: ClubSession & { reserved_capacity: number } = {
      id: `sess-${Date.now()}`,
      activity_id: data.activityId,
      title_uz: data.titleUz,
      title_en: data.titleEn,
      format: data.format,
      level: data.level,
      session_date: data.sessionDate,
      start_time: data.startTime,
      duration_minutes: data.durationMinutes,
      location_or_link: data.locationOrLink,
      total_capacity: data.totalCapacity,
      reserved_capacity: 0,
      available_capacity: data.totalCapacity,
      status: 'open',
      created_at: new Date().toISOString(),
    };

    db.sessions.push(newSession);

    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: operatorUser.id,
      admin_email: operatorUser.email,
      action: 'SESSION_CREATED',
      entity_type: 'session',
      entity_id: newSession.id,
      details: JSON.stringify(data),
      created_at: new Date().toISOString(),
    });

    await saveDatabase(db);
    return newSession;
  } finally {
    release();
  }
}

export async function deleteSession(
  sessionId: string,
  operatorUser: { id: string; role: string; email: string }
): Promise<boolean> {
  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    const index = db.sessions.findIndex((s) => s.id === sessionId);
    if (index === -1) {
      throw new Error('SESSION_NOT_FOUND');
    }

    const removed = db.sessions.splice(index, 1)[0];

    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: operatorUser.id,
      admin_email: operatorUser.email,
      action: 'SESSION_DELETED',
      entity_type: 'session',
      entity_id: sessionId,
      details: JSON.stringify({ title: removed.title_uz }),
      created_at: new Date().toISOString(),
    });

    await saveDatabase(db);

    broadcastRealtimeEvent('SESSION_DELETED', { sessionId });

    return true;
  } finally {
    release();
  }
}

export async function getClubSettings(): Promise<ClubSettings> {
  const db = await loadDatabase();
  return db.settings;
}

export async function updateClubSettings(
  newSettings: Partial<ClubSettings>,
  operatorUser: { id: string; role: string; email: string }
): Promise<ClubSettings> {
  if (operatorUser.role !== 'superadmin') {
    throw new Error('FORBIDDEN_SUPERADMIN_ONLY: Faqat Superadmin aloqa ma\'lumotlarini o\'zgartira oladi');
  }

  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    db.settings = {
      ...db.settings,
      ...newSettings,
    };

    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: operatorUser.id,
      admin_email: operatorUser.email,
      action: 'SETTINGS_UPDATED',
      entity_type: 'settings',
      entity_id: 'club_settings',
      details: JSON.stringify(newSettings),
      created_at: new Date().toISOString(),
    });

    await saveDatabase(db);

    broadcastRealtimeEvent('SETTINGS_UPDATED', { settings: db.settings });

    return db.settings;
  } finally {
    release();
  }
}

export async function updateAdminProfile(
  adminId: string,
  data: { fullName?: string; email?: string; password?: string },
  operatorUser: { id: string; role: string; email: string }
): Promise<AdminUser> {
  const release = await dbMutex.acquire();
  try {
    const db = await loadDatabase();
    const admin = db.admins.find((a) => a.id === adminId);
    if (!admin) {
      throw new Error('Admin topilmadi');
    }

    if (adminId !== operatorUser.id && operatorUser.role !== 'superadmin') {
      throw new Error('FORBIDDEN: Boshqa admin profilini faqat Superadmin o\'zgartira oladi');
    }

    if (data.fullName && data.fullName.trim().length >= 2) {
      admin.full_name = data.fullName.trim();
    }
    if (data.email && data.email.includes('@')) {
      admin.email = data.email.trim();
    }
    if (data.password && data.password.length >= 6) {
      admin.passwordHash = data.password;
    }

    db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      admin_id: operatorUser.id,
      admin_email: operatorUser.email,
      action: 'ADMIN_PROFILE_UPDATED',
      entity_type: 'admin_user',
      entity_id: adminId,
      details: JSON.stringify({ email: admin.email, fullName: admin.full_name }),
      created_at: new Date().toISOString(),
    });

    await saveDatabase(db);
    const { passwordHash, ...safeUser } = admin;
    return safeUser;
  } finally {
    release();
  }
}
