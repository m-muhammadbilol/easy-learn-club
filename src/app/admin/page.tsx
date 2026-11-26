'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useLanguage } from '@/locales';
import {
  Application,
  ClubSession,
  DashboardStats,
  AdminUser,
  AuditLog,
  ClubSettings,
  ApplicationStatus,
  ContactStatus,
  ClubFormat,
  SessionLevel,
} from '@/types';
import {
  Shield,
  Users,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Phone,
  PhoneCall,
  UserCheck,
  UserX,
  Radio,
  RefreshCw,
  LogOut,
  ChevronRight,
  AlertTriangle,
  FileText,
  Lock,
  Plus,
  Activity as ActivityIcon,
  Globe,
  Loader2,
  Settings,
  Trash2,
  MapPin,
  Mail,
  Send,
  Save,
  Check,
  X,
  Bell,
  KeyRound,
  UserCircle,
} from 'lucide-react';

// Web Audio API notification chime generator
function playNotificationChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    // Two-tone cheerful academic bell
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12); // A5

    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch (e) {
    // AudioContext might be muted or blocked by browser policy
  }
}

export default function AdminPage() {
  const { locale, setLocale, t } = useLanguage();

  // Authentication State
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Login Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard Navigation State
  const [activeTab, setActiveTab] = useState<
    'overview' | 'applications' | 'sessions' | 'contactSettings' | 'profile' | 'admins' | 'auditLogs'
  >('overview');

  // Dashboard Data State
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [sessions, setSessions] = useState<ClubSession[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [clubSettings, setClubSettings] = useState<ClubSettings | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);

  // Live Toast Notification State
  const [liveToast, setLiveToast] = useState<{
    id: string;
    studentName: string;
    sessionTitle: string;
  } | null>(null);

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all');

  // Contact Modal State (for recording student outreach)
  const [contactModalApp, setContactModalApp] = useState<Application | null>(null);
  const [contactStatus, setContactStatus] = useState<ContactStatus>('not_contacted');
  const [internalNotes, setInternalNotes] = useState('');
  const [savingContact, setSavingContact] = useState(false);

  // Reject Confirmation Modal State
  const [rejectModalApp, setRejectModalApp] = useState<Application | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  // Create Session Modal State
  const [createSessionModal, setCreateSessionModal] = useState(false);
  const [newSessTitleUz, setNewSessTitleUz] = useState('');
  const [newSessTitleEn, setNewSessTitleEn] = useState('');
  const [newSessFormat, setNewSessFormat] = useState<ClubFormat>('offline');
  const [newSessLevel, setNewSessLevel] = useState<SessionLevel>('all_levels');
  const [newSessDate, setNewSessDate] = useState('');
  const [newSessTime, setNewSessTime] = useState('18:00');
  const [newSessDuration, setNewSessDuration] = useState(90);
  const [newSessLocation, setNewSessLocation] = useState('FDTU 1-son akademik litsey');
  const [newSessCapacity, setNewSessCapacity] = useState(15);
  const [creatingSession, setCreatingSession] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  // Contact Settings Form State (Superadmin Only)
  const [settingsAddressUz, setSettingsAddressUz] = useState('');
  const [settingsAddressEn, setSettingsAddressEn] = useState('');
  const [settingsPhone, setSettingsPhone] = useState('');
  const [settingsEmail, setSettingsEmail] = useState('');
  const [settingsTelegram, setSettingsTelegram] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // Profile / Password Change Form State
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileNewPassword, setProfileNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Create Admin Modal State (Superadmin)
  const [createAdminModal, setCreateAdminModal] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

  // Check stored auth token on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('elc_admin_token');
    const savedUser = localStorage.getItem('elc_admin_user');
    if (savedToken && savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setToken(savedToken);
        setCurrentUser(parsed);
        setProfileName(parsed.full_name || '');
        setProfileEmail(parsed.email || '');
      } catch (e) {
        localStorage.removeItem('elc_admin_token');
        localStorage.removeItem('elc_admin_user');
      }
    }
    setAuthChecking(false);
  }, []);

  // Fetch all dashboard data
  const fetchData = useCallback(async (showLoading = true) => {
    if (!token) return;
    if (showLoading) setLoadingData(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };

      // Parallel fetching
      const [statsRes, appsRes, sessRes, settingsRes] = await Promise.all([
        fetch('/api/admin/stats', { headers, cache: 'no-store' }),
        fetch('/api/applications', { headers, cache: 'no-store' }),
        fetch('/api/sessions', { cache: 'no-store' }),
        fetch('/api/settings', { cache: 'no-store' }),
      ]);

      const [statsData, appsData, sessData, settingsData] = await Promise.all([
        statsRes.json().catch(() => ({})),
        appsRes.json().catch(() => ({})),
        sessRes.json().catch(() => ({})),
        settingsRes.json().catch(() => ({})),
      ]);

      if (appsData?.success) {
        setApplications(appsData.applications);
      }

      if (sessData?.success) {
        setSessions(sessData.sessions);
      }

      // Compute or update stats
      if (statsData?.success) {
        setStats(statsData.stats);
      } else if (appsData?.success && sessData?.success) {
        // Fallback computation so Overview is never blank
        const apps = appsData.applications || [];
        const sess = sessData.sessions || [];
        let registered = 0;
        let available = 0;
        sess.forEach((s: ClubSession) => {
          registered += s.reserved_capacity || 0;
          available += Math.max(0, s.total_capacity - (s.reserved_capacity || 0));
        });

        setStats({
          totalApplications: apps.length,
          pendingApplications: apps.filter((a: Application) => a.status === 'pending').length,
          approvedApplications: apps.filter((a: Application) => a.status === 'approved').length,
          rejectedApplications: apps.filter((a: Application) => a.status === 'rejected').length,
          activeActivities: 5,
          activeSessions: sess.length,
          registeredParticipants: registered,
          availableCapacity: available,
        });
      }

      if (settingsData?.success && settingsData.settings) {
        setClubSettings(settingsData.settings);
        setSettingsAddressUz(settingsData.settings.address_uz || '');
        setSettingsAddressEn(settingsData.settings.address_en || '');
        setSettingsPhone(settingsData.settings.phone || '');
        setSettingsEmail(settingsData.settings.email || '');
        setSettingsTelegram(settingsData.settings.telegram || '');
      }

      // If Superadmin, also fetch admins list and audit logs
      if (currentUser?.role === 'superadmin') {
        const [usersRes, logsRes] = await Promise.all([
          fetch('/api/admin/users', { headers, cache: 'no-store' }),
          fetch('/api/admin/logs', { headers, cache: 'no-store' }),
        ]);
        const [usersData, logsData] = await Promise.all([
          usersRes.json().catch(() => ({})),
          logsRes.json().catch(() => ({})),
        ]);
        if (usersData?.success) setAdminUsers(usersData.admins);
        if (logsData?.success) setAuditLogs(logsData.logs);
      }
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      if (showLoading) setLoadingData(false);
    }
  }, [token, currentUser]);

  // Trigger initial fetch when token or currentUser changes
  useEffect(() => {
    if (token && currentUser) {
      fetchData();
      const intervalId = window.setInterval(() => {
        if (document.visibilityState === 'visible') fetchData(false);
      }, 30_000);
      const refreshOnFocus = () => {
        if (document.visibilityState === 'visible') fetchData(false);
      };
      document.addEventListener('visibilitychange', refreshOnFocus);
      return () => {
        window.clearInterval(intervalId);
        document.removeEventListener('visibilitychange', refreshOnFocus);
      };
    }
  }, [token, currentUser, fetchData]);

  // Real-time SSE Connection with Chime & Toast Notification
  useEffect(() => {
    if (!token) return;

    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/realtime');

      eventSource.onopen = () => {
        setSseConnected(true);
      };

      eventSource.addEventListener('APPLICATION_CREATED', (e: any) => {
        try {
          const payload = JSON.parse(e.data)?.payload;
          const studentName = payload?.application?.student_name || 'Yangi talaba';
          const sessionTitle = payload?.session?.title_uz || 'Sessiya';

          // Play chime sound
          playNotificationChime();

          // Show floating notification toast
          setLiveToast({
            id: String(Date.now()),
            studentName,
            sessionTitle,
          });

          // Auto-hide toast after 6 seconds
          setTimeout(() => {
            setLiveToast(null);
          }, 6000);
        } catch (err) {}

        // Instant data refresh
        fetchData();
      });

      eventSource.addEventListener('APPLICATION_UPDATED', () => {
        fetchData();
      });

      eventSource.addEventListener('APPLICATION_DELETED', () => {
        fetchData();
      });

      eventSource.addEventListener('SESSION_DELETED', () => {
        fetchData();
      });

      eventSource.addEventListener('SETTINGS_UPDATED', () => {
        fetchData();
      });

      eventSource.onerror = () => {
        setSseConnected(false);
      };
    } catch (e) {
      console.error('SSE connection error:', e);
    }

    return () => {
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [token, fetchData]);

  // Calculate Pending Count Badge with Max 10 and 10+
  const pendingCount = applications.filter((a) => a.status === 'pending').length;
  const pendingBadgeText = pendingCount > 10 ? '10+' : String(pendingCount);

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setLoginError(data.message || 'Invalid credentials');
        return;
      }

      setToken(data.token);
      setCurrentUser(data.user);
      setProfileName(data.user.full_name || '');
      setProfileEmail(data.user.email || '');
      localStorage.setItem('elc_admin_token', data.token);
      localStorage.setItem('elc_admin_user', JSON.stringify(data.user));
    } catch (err: any) {
      setLoginError('Authentication failed. Please try again.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Handle Logout
  const handleLogout = () => {
    setToken(null);
    setCurrentUser(null);
    localStorage.removeItem('elc_admin_token');
    localStorage.removeItem('elc_admin_user');
  };

  // Quick Approve Application
  const handleApprove = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/applications/${id}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        fetchData();
      }
    } catch (e) {
      console.error('Approve failed:', e);
    }
  };

  // Open Reject Modal
  const openRejectModal = (app: Application) => {
    setRejectModalApp(app);
    setRejectReason('');
  };

  // Confirm Rejection & Atomic Seat Release
  const handleConfirmReject = async () => {
    if (!token || !rejectModalApp) return;
    setRejecting(true);
    try {
      const res = await fetch(`/api/applications/${rejectModalApp.id}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: rejectReason }),
      });
      const data = await res.json();
      if (data.success) {
        setRejectModalApp(null);
        fetchData();
      }
    } catch (e) {
      console.error('Reject failed:', e);
    } finally {
      setRejecting(false);
    }
  };

  // Open Contact Outcome Modal
  const openContactModal = (app: Application) => {
    setContactModalApp(app);
    setContactStatus(app.contact_status);
    setInternalNotes(app.internal_notes || '');
  };

  // Save Contact Outcome
  const handleSaveContact = async () => {
    if (!token || !contactModalApp) return;
    setSavingContact(true);
    try {
      const res = await fetch(`/api/applications/${contactModalApp.id}/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          contactStatus,
          internalNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setContactModalApp(null);
        fetchData();
      }
    } catch (e) {
      console.error('Save contact failed:', e);
    } finally {
      setSavingContact(false);
    }
  };

  // Create New Session (Admin/Superadmin)
  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSessionError(null);
    setCreatingSession(true);

    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          activityId: 'act-1',
          titleUz: newSessTitleUz.trim(),
          titleEn: newSessTitleEn.trim() || newSessTitleUz.trim(),
          format: newSessFormat,
          level: newSessLevel,
          sessionDate: newSessDate,
          startTime: newSessTime,
          durationMinutes: Number(newSessDuration),
          locationOrLink: newSessLocation.trim(),
          totalCapacity: Number(newSessCapacity),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setSessionError(data.error || 'Failed to create session');
        return;
      }

      setCreateSessionModal(false);
      setNewSessTitleUz('');
      setNewSessTitleEn('');
      fetchData();
    } catch (err: any) {
      setSessionError('Network error while creating session');
    } finally {
      setCreatingSession(false);
    }
  };

  // Delete Session
  const handleDeleteSession = async (sessionId: string) => {
    if (!token) return;
    if (!confirm("Haqiqatan ham bu sessiyani o'chirmoqchimisiz?")) return;

    try {
      const res = await fetch(`/api/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        fetchData();
      }
    } catch (e) {
      console.error('Failed to delete session:', e);
    }
  };

  // Save Contact Settings (Superadmin Only)
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingSettings(true);
    setSettingsSuccess(false);
    setSettingsError(null);

    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          address_uz: settingsAddressUz.trim(),
          address_en: settingsAddressEn.trim(),
          phone: settingsPhone.trim(),
          email: settingsEmail.trim(),
          telegram: settingsTelegram.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setSettingsError(data.message || "Faqat Bosh Administrator (Superadmin) o'zgartira oladi");
        return;
      }

      setClubSettings(data.settings);
      setSettingsSuccess(true);
      setTimeout(() => setSettingsSuccess(false), 3500);
    } catch (e) {
      setSettingsError("Aloqa ma'lumotlarini saqlashda xatolik yuz berdi");
    } finally {
      setSavingSettings(false);
    }
  };

  // Save Profile & Password (Username/Password change)
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingProfile(true);
    setProfileSuccess(false);
    setProfileError(null);

    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: profileName.trim(),
          email: profileEmail.trim(),
          password: profileNewPassword.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setProfileError(data.error || data.message || 'Profilni yangilab bo\'lmadi');
        return;
      }

      setCurrentUser(data.user);
      setToken(data.token);
      localStorage.setItem('elc_admin_token', data.token);
      localStorage.setItem('elc_admin_user', JSON.stringify(data.user));
      setProfileNewPassword('');
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3500);
    } catch (err: any) {
      setProfileError('Server bilan ulanishda xatolik');
    } finally {
      setSavingProfile(false);
    }
  };

  // Toggle Admin Status (Superadmin Only)
  const handleToggleAdminStatus = async (adminId: string) => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ adminId }),
      });
      const data = await res.json();
      if (data.success) {
        fetchData();
      }
    } catch (e) {
      console.error('Toggle admin status error:', e);
    }
  };

  const handleDeleteAdmin = async (admin: AdminUser) => {
    if (!token || !window.confirm(`${t.admin.adminsManagement.confirmDeleteAdmin}\n${admin.email}`)) return;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ adminId: admin.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not delete admin');
      fetchData();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Adminni o\'chirib bo\'lmadi');
    }
  };

  const handleDeleteApplication = async (application: Application) => {
    if (!token || !window.confirm(`${t.admin.applications.confirmDelete}\n${application.student_name}`)) return;
    try {
      const res = await fetch(`/api/applications/${application.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || t.admin.applications.deleteFailed);
      fetchData();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : t.admin.applications.deleteFailed);
    }
  };

  const handleClearApplicationHistory = async () => {
    if (!token || !window.confirm(t.admin.applications.confirmClearHistory)) return;
    try {
      const res = await fetch('/api/applications', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || t.admin.applications.clearFailed);
      fetchData();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : t.admin.applications.clearFailed);
    }
  };

  // Create Admin User (Superadmin Only)
  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setAdminError(null);
    setCreatingAdmin(true);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: newAdminEmail.trim(),
          fullName: newAdminName.trim(),
          password: newAdminPass,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setAdminError(data.message || data.error || 'Faqat Superadmin yangi admin qo\'sha oladi');
        return;
      }

      setCreateAdminModal(false);
      setNewAdminEmail('');
      setNewAdminName('');
      setNewAdminPass('');
      fetchData();
    } catch (err: any) {
      setAdminError('Server bilan ulanishda xatolik');
    } finally {
      setCreatingAdmin(false);
    }
  };

  // Filter applications list
  const filteredApplications = applications.filter((app) => {
    if (statusFilter !== 'all' && app.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchName = app.student_name.toLowerCase().includes(q);
      const matchPhone = app.student_phone.replace(/\s+/g, '').includes(q.replace(/\s+/g, ''));
      if (!matchName && !matchPhone) return false;
    }
    return true;
  });

  if (authChecking) {
    return (
      <div className="min-h-screen bg-burgundy-dark flex items-center justify-center text-ivory">
        <Loader2 className="w-8 h-8 animate-spin text-gold" />
      </div>
    );
  }

  // If NOT authenticated: render Login Portal
  if (!currentUser || !token) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-burgundy-dark via-burgundy to-burgundy-dark flex flex-col justify-center py-12 sm:px-6 lg:px-8 px-4 text-ivory selection:bg-gold selection:text-burgundy">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-4">
          <div className="relative w-20 h-20 mx-auto rounded-full overflow-hidden border-2 border-gold shadow-gold">
            <Image src="/logo.jpg" alt="Easy Learn Club" fill className="object-cover" priority />
          </div>
          <div>
            <h2 className="font-academic text-2xl sm:text-3xl font-bold tracking-wide text-ivory">
              {t.admin.loginTitle}
            </h2>
            <p className="text-xs sm:text-sm text-gold/80 mt-1 uppercase tracking-wider">
              {t.admin.loginSubtitle}
            </p>
          </div>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white text-gray-900 py-8 px-6 sm:px-10 rounded-2xl shadow-2xl border border-gold/40">
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-burgundy-dark mb-1.5">
                  {t.admin.email}
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="superadmin@easylearn.club"
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-burgundy"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-burgundy-dark mb-1.5">
                  {t.admin.password}
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-burgundy"
                />
              </div>

              {loginError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-burgundy hover:bg-burgundy-light text-ivory font-bold py-3 rounded-xl shadow-academic transition-colors flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                {loginLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t.admin.loggingIn}</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-gold" />
                    <span>{t.admin.loginButton}</span>
                  </>
                )}
              </button>

              <div className="pt-2 text-center">
                <Link href="/" className="text-xs text-burgundy hover:underline font-medium">
                  ← {t.nav.home}ga qaytish
                </Link>
              </div>
            </form>
          </div>

        </div>
      </div>
    );
  }

  // If AUTHENTICATED: Full Admin Dashboard
  return (
    <div className="min-h-screen bg-surface-50 text-gray-900 flex flex-col relative">
      {/* FLOATING REAL-TIME TOAST NOTIFICATION */}
      {liveToast && (
        <div className="fixed top-4 right-4 z-50 animate-toast max-w-sm w-full bg-burgundy text-ivory p-4 rounded-2xl border-2 border-gold shadow-2xl flex items-start gap-3">
          <div className="p-2 bg-gold/20 rounded-xl text-gold shrink-0">
            <Bell className="w-5 h-5 animate-bounce" />
          </div>
          <div className="flex-1 pr-2">
            <div className="font-bold text-xs uppercase tracking-wider text-gold">
              Yangi ariza kelib tushdi!
            </div>
            <p className="text-sm font-semibold text-white mt-0.5">{liveToast.studentName}</p>
            <p className="text-[11px] text-ivory/80 truncate">{liveToast.sessionTitle}</p>
          </div>
          <button
            onClick={() => setLiveToast(null)}
            className="text-ivory/60 hover:text-white p-1 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Administrative Bar */}
      <header className="sticky top-0 z-40 bg-burgundy-dark text-ivory border-b border-gold/25 shadow-academic px-3 sm:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden border border-gold">
              <Image src="/logo.jpg" alt="Logo" fill className="object-cover" />
            </div>
            <div>
              <span className="font-academic text-sm sm:text-lg font-bold text-ivory tracking-wide block leading-tight">
                EASY LEARN CLUB
              </span>
              <span className="text-[9px] sm:text-[10px] text-gold tracking-widest uppercase block">
                {t.admin.title}
              </span>
            </div>
          </Link>

          {/* Real-time Status Badge */}
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-black/30 border border-gold/30">
            <span
              className={`w-2 h-2 rounded-full ${
                sseConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span className="text-ivory/90 text-[10px]">
              {sseConnected ? 'Jonli • har 30 soniyada tekshiriladi' : 'Har 30 soniyada yangilanadi'}
            </span>
          </div>
        </div>

        {/* User Identity & Logout */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => setLocale(locale === 'uz' ? 'en' : 'uz')}
            className="px-2 py-1 rounded border border-gold/40 text-[11px] font-bold text-ivory hover:bg-gold/10 flex items-center gap-1"
          >
            <Globe className="w-3 h-3 text-gold" />
            <span>{locale.toUpperCase()}</span>
          </button>

          <div
            onClick={() => setActiveTab('profile')}
            className="hidden md:flex flex-col text-right cursor-pointer hover:opacity-90"
            title="Profilni tahrirlash"
          >
            <span className="text-xs font-bold text-ivory leading-tight hover:underline flex items-center gap-1 justify-end">
              <span>{currentUser.full_name}</span>
            </span>
            <span className="text-[10px] text-gold uppercase tracking-wider">
              {currentUser.role === 'superadmin' ? t.admin.superadminBadge : t.admin.adminBadge}
            </span>
          </div>

          <button
            onClick={() => fetchData()}
            title="Ma'lumotlarni yangilash"
            className="p-1.5 text-ivory hover:text-gold rounded-lg hover:bg-white/10 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleLogout}
            title={t.admin.logout}
            className="p-1.5 text-red-300 hover:text-red-100 rounded-lg hover:bg-white/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Admin Dashboard Container */}
      <div className="flex-grow max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
        {/* Navigation Tabs Bar with horizontal scroll on mobile */}
        <div className="flex items-center border-b border-gray-200 overflow-x-auto pb-1 gap-1 sm:gap-2 no-scrollbar">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-2 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'overview'
                ? 'border-burgundy text-burgundy bg-white shadow-sm'
                : 'border-transparent text-gray-600 hover:text-burgundy'
            }`}
          >
            <ActivityIcon className="w-4 h-4" />
            <span>{t.admin.tabs.overview}</span>
          </button>

          {/* Applications Inbox tab with Pending Count (Max 10 / 10+) */}
          <button
            onClick={() => setActiveTab('applications')}
            className={`px-3 py-2 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'applications'
                ? 'border-burgundy text-burgundy bg-white shadow-sm'
                : 'border-transparent text-gray-600 hover:text-burgundy'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{t.admin.tabs.applications}</span>
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-white animate-badge-pulse shadow-sm">
                {pendingBadgeText}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('sessions')}
            className={`px-3 py-2 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'sessions'
                ? 'border-burgundy text-burgundy bg-white shadow-sm'
                : 'border-transparent text-gray-600 hover:text-burgundy'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>{t.admin.tabs.sessions}</span>
          </button>

          {/* Contact Settings (Superadmin Only) */}
          {currentUser.role === 'superadmin' && (
            <button
              onClick={() => setActiveTab('contactSettings')}
              className={`px-3 py-2 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'contactSettings'
                  ? 'border-burgundy text-burgundy bg-white shadow-sm'
                  : 'border-transparent text-gray-600 hover:text-burgundy'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Aloqa sozlamalari</span>
            </button>
          )}

          {/* Profile & Password Tab */}
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-3 py-2 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-burgundy text-burgundy bg-white shadow-sm'
                : 'border-transparent text-gray-600 hover:text-burgundy'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Profil & Parol</span>
          </button>

          {/* Superadmin Restricted Tabs */}
          {currentUser.role === 'superadmin' && (
            <>
              <button
                onClick={() => setActiveTab('admins')}
                className={`px-3 py-2 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'admins'
                    ? 'border-burgundy text-burgundy bg-white shadow-sm'
                    : 'border-transparent text-gray-600 hover:text-burgundy'
                }`}
              >
                <Shield className="w-4 h-4 text-gold-dark" />
                <span>{t.admin.tabs.admins}</span>
              </button>

              <button
                onClick={() => setActiveTab('auditLogs')}
                className={`px-3 py-2 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'auditLogs'
                    ? 'border-burgundy text-burgundy bg-white shadow-sm'
                    : 'border-transparent text-gray-600 hover:text-burgundy'
                }`}
              >
                <FileText className="w-4 h-4 text-gold-dark" />
                <span>{t.admin.tabs.auditLogs}</span>
              </button>
            </>
          )}
        </div>

        {/* TAB 1: OVERVIEW & STATS */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gold/30 shadow-academic">
                <span className="text-[11px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider block">
                  {t.admin.stats.total}
                </span>
                <span className="font-academic text-xl sm:text-3xl font-bold text-burgundy-dark mt-1 block">
                  {stats ? stats.totalApplications : applications.length}
                </span>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-200 bg-amber-50/40 shadow-academic">
                <span className="text-[11px] sm:text-xs font-bold text-amber-800 uppercase tracking-wider block">
                  {t.admin.stats.pending}
                </span>
                <span className="font-academic text-xl sm:text-3xl font-bold text-amber-700 mt-1 block">
                  {stats
                    ? stats.pendingApplications
                    : applications.filter((a) => a.status === 'pending').length}
                </span>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-emerald-200 bg-emerald-50/40 shadow-academic">
                <span className="text-[11px] sm:text-xs font-bold text-emerald-800 uppercase tracking-wider block">
                  {t.admin.stats.approved}
                </span>
                <span className="font-academic text-xl sm:text-3xl font-bold text-emerald-700 mt-1 block">
                  {stats
                    ? stats.approvedApplications
                    : applications.filter((a) => a.status === 'approved').length}
                </span>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-red-200 bg-red-50/30 shadow-academic">
                <span className="text-[11px] sm:text-xs font-bold text-red-800 uppercase tracking-wider block">
                  {t.admin.stats.rejected}
                </span>
                <span className="font-academic text-xl sm:text-3xl font-bold text-red-700 mt-1 block">
                  {stats
                    ? stats.rejectedApplications
                    : applications.filter((a) => a.status === 'rejected').length}
                </span>
              </div>
            </div>

            {/* Capacity & Activities Metric Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gold/30 shadow-academic space-y-4">
                <h3 className="font-academic text-base sm:text-lg font-bold text-burgundy-dark flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-gold-dark" />
                  <span>Sessiyalar va umumiy sig&apos;im holati</span>
                </h3>

                <div className="space-y-3">
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span className="text-gray-600 font-medium">{t.admin.stats.activeSessions}:</span>
                    <span className="font-bold text-gray-900">{sessions.length} ta</span>
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span className="text-gray-600 font-medium">{t.admin.stats.participants}:</span>
                    <span className="font-bold text-burgundy">
                      {sessions.reduce((acc, s) => acc + (s.reserved_capacity || 0), 0)} nafar
                    </span>
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span className="text-gray-600 font-medium">{t.admin.stats.availableSeats}:</span>
                    <span className="font-bold text-emerald-700">
                      {sessions.reduce(
                        (acc, s) => acc + Math.max(0, s.total_capacity - (s.reserved_capacity || 0)),
                        0
                      )}{' '}
                      ta o&apos;rin
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gold/30 shadow-academic space-y-4">
                <h3 className="font-academic text-base sm:text-lg font-bold text-burgundy-dark flex items-center gap-2">
                  <Radio className="w-5 h-5 text-emerald-600 animate-pulse" />
                  <span>Real-time jonli bildirishnoma</span>
                </h3>
                <p className="text-xs text-gray-600 leading-relaxed font-normal">
                  Yangi ariza tushishi bilan ekranda maxsus qo&apos;ng&apos;iroq ovozi yangraydi va
                  ariza darhol qutiga kelib tushadi. Kutilayotgan arizalar soni avtomatik sanaladi (10
                  dan oshganda 10+ ko&apos;rsatiladi).
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    onClick={() => setActiveTab('applications')}
                    className="w-full py-2.5 bg-burgundy hover:bg-burgundy-light text-ivory rounded-xl text-xs font-bold transition-colors"
                  >
                    Arizalarni ko&apos;rish ({applications.length}) →
                  </button>
                  <button
                    onClick={() => setActiveTab('sessions')}
                    className="w-full py-2.5 bg-gold hover:bg-gold-light text-burgundy-dark rounded-xl text-xs font-bold transition-colors"
                  >
                    Sessiyalarni boshqarish →
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: APPLICATIONS MANAGEMENT (SHARED INBOX) */}
        {activeTab === 'applications' && (
          <div className="space-y-4">
            {/* Search and Filters Bar */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gold/30 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
              {/* Search */}
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.admin.applications.searchPlaceholder}
                  className="w-full pl-10 pr-4 py-2 bg-surface-50 border border-gray-300 rounded-xl text-xs font-medium text-gray-900 focus:outline-none focus:ring-1 focus:ring-burgundy"
                />
              </div>

              {/* Status Filter Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full md:w-auto">
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    statusFilter === 'all'
                      ? 'bg-burgundy text-ivory'
                      : 'bg-gray-100 text-gray-600 hover:text-burgundy'
                  }`}
                >
                  {t.admin.applications.filterAll} ({applications.length})
                </button>
                <button
                  onClick={() => setStatusFilter('pending')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    statusFilter === 'pending'
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                  }`}
                >
                  {t.admin.applications.statusPending} ({applications.filter((a) => a.status === 'pending').length})
                </button>
                <button
                  onClick={() => setStatusFilter('approved')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    statusFilter === 'approved'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  {t.admin.applications.statusApproved}
                </button>
                <button
                  onClick={() => setStatusFilter('rejected')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    statusFilter === 'rejected'
                      ? 'bg-red-700 text-white'
                      : 'bg-red-50 text-red-800 hover:bg-red-100'
                  }`}
                >
                  {t.admin.applications.statusRejected}
                </button>
                {currentUser.role === 'superadmin' && (
                  <button
                    onClick={handleClearApplicationHistory}
                    disabled={applications.length === 0}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t.admin.applications.clearHistory}
                  </button>
                )}
              </div>
            </div>

            {/* Mobile-Friendly Cards for small screens */}
            <div className="md:hidden space-y-3">
              {filteredApplications.length === 0 ? (
                <div className="text-center py-8 bg-white rounded-xl border border-gray-200 text-xs text-gray-500">
                  {t.admin.applications.noApplications}
                </div>
              ) : (
                filteredApplications.map((app) => {
                  const sessionTitle = app.session
                    ? locale === 'uz'
                      ? app.session.title_uz
                      : app.session.title_en
                    : 'Sessiya';

                  return (
                    <div
                      key={app.id}
                      className="bg-white p-4 rounded-xl border border-gold/30 shadow-sm space-y-3 hover:border-gold transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-bold text-gray-900 text-sm">{app.student_name}</h4>
                          <span className="text-[10px] text-gray-500 font-mono">
                            {app.id} • {app.student_age} yosh
                          </span>
                        </div>
                        {app.status === 'pending' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            {t.admin.applications.statusPending}
                          </span>
                        )}
                        {app.status === 'approved' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {t.admin.applications.statusApproved}
                          </span>
                        )}
                        {app.status === 'rejected' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                            {t.admin.applications.statusRejected}
                          </span>
                        )}
                      </div>

                      <div className="text-xs space-y-1 text-gray-700">
                        <div className="flex items-center gap-1.5 font-mono font-medium">
                          <Phone className="w-3.5 h-3.5 text-gold-dark" />
                          <a href={`tel:${app.student_phone}`} className="text-burgundy font-bold">
                            {app.student_phone}
                          </a>
                        </div>
                        <div className="text-[11px] text-gray-600 truncate">
                          {sessionTitle} ({app.session?.session_date})
                        </div>
                        <div className="text-[11px] text-gray-500 flex items-center gap-1">
                          <span className="font-semibold">Aloqa:</span>
                          <span>
                            {app.contact_status === 'contacted_successful'
                              ? t.admin.contact.successful
                              : app.contact_status === 'contacted_unreachable'
                              ? t.admin.contact.unreachable
                              : app.contact_status === 'follow_up_needed'
                              ? t.admin.contact.followUp
                              : t.admin.contact.notContacted}
                          </span>
                        </div>
                        {app.internal_notes && (
                          <div className="text-[10px] text-gray-500 italic bg-surface-50 p-1.5 rounded">
                            &quot;{app.internal_notes}&quot;
                          </div>
                        )}
                      </div>

                      {/* Action buttons */}
                      <div className="pt-2 border-t border-gray-100 flex items-center gap-2">
                        <button
                          onClick={() => openContactModal(app)}
                          className="flex-1 py-1.5 rounded-lg border border-gold/40 text-burgundy font-bold text-xs flex items-center justify-center gap-1 hover:bg-gold/10"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>Aloqa</span>
                        </button>
                        {app.status !== 'approved' && (
                          <button
                            onClick={() => handleApprove(app.id)}
                            className="flex-1 py-1.5 rounded-lg bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1 hover:bg-emerald-800"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Tasdiqlash</span>
                          </button>
                        )}
                        {app.status !== 'rejected' && (
                          <button
                            onClick={() => openRejectModal(app)}
                            className="flex-1 py-1.5 rounded-lg bg-red-50 text-red-700 font-bold text-xs flex items-center justify-center gap-1 hover:bg-red-100"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>Rad etish</span>
                          </button>
                        )}
                        {currentUser.role === 'superadmin' && (
                          <button
                            onClick={() => handleDeleteApplication(app)}
                            title={t.admin.applications.delete}
                            className="px-2 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-bold text-xs inline-flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block bg-white rounded-2xl border border-gold/30 shadow-academic overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-gray-700">
                  <thead className="bg-surface-50 text-burgundy-dark font-bold uppercase tracking-wider text-[11px] border-b border-gray-200">
                    <tr>
                      <th className="py-3 px-4">{t.admin.applications.thName}</th>
                      <th className="py-3 px-4">{t.admin.applications.thPhone}</th>
                      <th className="py-3 px-4">{t.admin.applications.thAge}</th>
                      <th className="py-3 px-4">{t.admin.applications.thSession}</th>
                      <th className="py-3 px-4">{t.admin.applications.thStatus}</th>
                      <th className="py-3 px-4">{t.admin.applications.thContact}</th>
                      <th className="py-3 px-4 text-right">{t.admin.applications.thActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-normal">
                    {filteredApplications.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-12 text-gray-500">
                          {t.admin.applications.noApplications}
                        </td>
                      </tr>
                    ) : (
                      filteredApplications.map((app) => {
                        const sessionTitle = app.session
                          ? locale === 'uz'
                            ? app.session.title_uz
                            : app.session.title_en
                          : 'Sessiya';

                        return (
                          <tr key={app.id} className="hover:bg-gray-50/80 transition-colors">
                            <td className="py-3.5 px-4 font-bold text-gray-900">
                              <div>{app.student_name}</div>
                              <span className="text-[10px] font-mono text-gray-400">{app.id}</span>
                            </td>

                            <td className="py-3.5 px-4 font-mono font-medium text-gray-800">
                              <a
                                href={`tel:${app.student_phone.replace(/\s+/g, '')}`}
                                className="text-burgundy hover:underline flex items-center gap-1 font-semibold"
                              >
                                <Phone className="w-3.5 h-3.5 text-gold-dark" />
                                <span>{app.student_phone}</span>
                              </a>
                            </td>

                            <td className="py-3.5 px-4">{app.student_age} yosh</td>

                            <td className="py-3.5 px-4 max-w-xs">
                              <div className="font-semibold text-gray-900 truncate">
                                {sessionTitle}
                              </div>
                              <span className="text-[10px] text-gray-500">
                                {app.session?.session_date} • {app.session?.start_time}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              {app.status === 'pending' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                                  <Clock className="w-3 h-3" />
                                  <span>{t.admin.applications.statusPending}</span>
                                </span>
                              )}
                              {app.status === 'approved' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>{t.admin.applications.statusApproved}</span>
                                </span>
                              )}
                              {app.status === 'rejected' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800">
                                  <XCircle className="w-3 h-3" />
                                  <span>{t.admin.applications.statusRejected}</span>
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`inline-block w-2 h-2 rounded-full ${
                                    app.contact_status === 'contacted_successful'
                                      ? 'bg-emerald-500'
                                      : app.contact_status === 'contacted_unreachable'
                                      ? 'bg-red-500'
                                      : app.contact_status === 'follow_up_needed'
                                      ? 'bg-amber-500'
                                      : 'bg-gray-300'
                                  }`}
                                />
                                <span className="text-[11px] font-medium text-gray-700 capitalize">
                                  {app.contact_status === 'contacted_successful'
                                    ? t.admin.contact.successful
                                    : app.contact_status === 'contacted_unreachable'
                                    ? t.admin.contact.unreachable
                                    : app.contact_status === 'follow_up_needed'
                                    ? t.admin.contact.followUp
                                    : t.admin.contact.notContacted}
                                </span>
                              </div>
                              {app.internal_notes && (
                                <div className="text-[10px] text-gray-500 italic truncate max-w-[150px] mt-0.5">
                                  &quot;{app.internal_notes}&quot;
                                </div>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                              <button
                                onClick={() => openContactModal(app)}
                                title={t.admin.applications.recordContact}
                                className="px-2.5 py-1.5 rounded-lg border border-gold/40 text-burgundy hover:bg-gold/10 font-bold text-xs inline-flex items-center gap-1"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                                <span>{t.admin.applications.recordContact}</span>
                              </button>

                              {app.status !== 'approved' && (
                                <button
                                  onClick={() => handleApprove(app.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs inline-flex items-center gap-1"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>{t.admin.applications.approve}</span>
                                </button>
                              )}

                              {app.status !== 'rejected' && (
                                <button
                                  onClick={() => openRejectModal(app)}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs inline-flex items-center gap-1"
                                >
                                  <UserX className="w-3.5 h-3.5" />
                                  <span>{t.admin.applications.reject}</span>
                                </button>
                              )}
                              {currentUser.role === 'superadmin' && (
                                <button
                                  onClick={() => handleDeleteApplication(app)}
                                  title={t.admin.applications.delete}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{t.admin.applications.delete}</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SESSIONS & CAPACITIES */}
        {activeTab === 'sessions' && (
          <div className="space-y-4">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gold/30 shadow-academic space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-academic text-base sm:text-lg font-bold text-burgundy-dark">
                    {t.admin.sessions.title}
                  </h3>
                  <p className="text-xs text-gray-600 font-light">
                    Sessiyalar yaratish, o&apos;rinlar sig&apos;imini belgilash va holatini nazorat qilish.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setSessionError(null);
                    setCreateSessionModal(true);
                  }}
                  className="bg-gold hover:bg-gold-light text-burgundy-dark font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <Plus className="w-4 h-4 text-burgundy" />
                  <span>+ Yangi sessiya qo&apos;shish</span>
                </button>
              </div>

              {/* Sessions Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-gray-700">
                  <thead className="bg-surface-50 text-burgundy-dark font-bold uppercase text-[11px] border-b border-gray-200">
                    <tr>
                      <th className="py-3 px-4">{t.admin.sessions.thTitle}</th>
                      <th className="py-3 px-4">{t.admin.sessions.thFormat}</th>
                      <th className="py-3 px-4">{t.admin.sessions.thLevel}</th>
                      <th className="py-3 px-4">{t.admin.sessions.thDate}</th>
                      <th className="py-3 px-4">{t.admin.sessions.thCapacity}</th>
                      <th className="py-3 px-4">{t.admin.sessions.thStatus}</th>
                      <th className="py-3 px-4 text-right">Amallar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {sessions.map((sess) => {
                      const isFull = sess.available_capacity <= 0;
                      return (
                        <tr key={sess.id} className="hover:bg-gray-50">
                          <td className="py-3 px-4 font-bold text-gray-900">
                            <div>{locale === 'uz' ? sess.title_uz : sess.title_en}</div>
                            <span className="text-[10px] text-gray-400 font-normal truncate block max-w-xs">
                              {sess.location_or_link}
                            </span>
                          </td>
                          <td className="py-3 px-4 uppercase font-semibold text-[11px]">
                            {sess.format === 'online' ? (
                              <span className="text-purple-700 font-bold">Online (Soon)</span>
                            ) : (
                              'Offline'
                            )}
                          </td>
                          <td className="py-3 px-4">{t.activities.levels[sess.level]}</td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {sess.session_date} • {sess.start_time}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-bold">
                              {sess.reserved_capacity} / {sess.total_capacity}
                            </div>
                            <span className="text-[10px] text-gray-500">
                              ({sess.available_capacity} {t.admin.sessions.available})
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                isFull
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {isFull ? t.admin.sessions.full : t.admin.sessions.open}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => handleDeleteSession(sess.id)}
                              title="O'chirish"
                              className="text-red-500 hover:text-red-700 p-1.5 rounded hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: CONTACT & PLATFORM SETTINGS (SUPERADMIN ONLY) */}
        {activeTab === 'contactSettings' && currentUser.role === 'superadmin' && (
          <div className="max-w-2xl bg-white p-5 sm:p-7 rounded-2xl border border-gold/30 shadow-academic space-y-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold/15 text-burgundy-dark font-bold text-[10px] uppercase mb-2">
                <Shield className="w-3.5 h-3.5 text-gold-dark" />
                <span>Faqat Superadmin huquqi</span>
              </div>
              <h3 className="font-academic text-lg font-bold text-burgundy-dark flex items-center gap-2">
                <MapPin className="w-5 h-5 text-gold-dark" />
                <span>Aloqa ma&apos;lumotlarini tahrirlash</span>
              </h3>
              <p className="text-xs text-gray-600 mt-1 font-light">
                Telefon raqam, email, telegram va manzilni faqat Bosh Administrator (Superadmin) o&apos;zgartira oladi.
              </p>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Manzil (O&apos;zbekcha)
                </label>
                <input
                  type="text"
                  required
                  value={settingsAddressUz}
                  onChange={(e) => setSettingsAddressUz(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-gray-300 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-burgundy"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Manzil (Inglizcha)
                </label>
                <input
                  type="text"
                  required
                  value={settingsAddressEn}
                  onChange={(e) => setSettingsAddressEn(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-gray-300 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-burgundy"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                    Telefon raqam
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsPhone}
                    onChange={(e) => setSettingsPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-surface-50 border border-gray-300 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-burgundy"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                    Email manzil
                  </label>
                  <input
                    type="email"
                    required
                    value={settingsEmail}
                    onChange={(e) => setSettingsEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-surface-50 border border-gray-300 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-burgundy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Telegram username
                </label>
                <input
                  type="text"
                  required
                  value={settingsTelegram}
                  onChange={(e) => setSettingsTelegram(e.target.value)}
                  placeholder="@easylearn_club"
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-gray-300 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-burgundy"
                />
              </div>

              {settingsSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Aloqa ma&apos;lumotlari muvaffaqiyatli saqlandi! Saytda darhol aks etadi.</span>
                </div>
              )}

              {settingsError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{settingsError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={savingSettings}
                className="w-full sm:w-auto px-6 py-3 bg-burgundy hover:bg-burgundy-light text-ivory text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-academic transition-colors disabled:opacity-50"
              >
                {savingSettings ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saqlanmoqda...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-gold" />
                    <span>O&apos;zgarishlarni saqlash</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* TAB 5: PROFILE & PASSWORD (USERNAME / PASSWORD CHANGE) */}
        {activeTab === 'profile' && (
          <div className="max-w-2xl bg-white p-5 sm:p-7 rounded-2xl border border-gold/30 shadow-academic space-y-6">
            <div>
              <h3 className="font-academic text-lg font-bold text-burgundy-dark flex items-center gap-2">
                <UserCircle className="w-5 h-5 text-gold-dark" />
                <span>Admin Profil & Maxfiy so&apos;zni o&apos;zgartirish</span>
              </h3>
              <p className="text-xs text-gray-600 mt-1 font-light">
                Bu yerda o&apos;zingizning ismingiz, login email manzilingiz (username) va yangi parolingizni belgilashingiz mumkin.
              </p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  To&apos;liq ismingiz
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-gray-300 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-burgundy"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Email manzil (Login / Username)
                </label>
                <input
                  type="email"
                  required
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-gray-300 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-burgundy"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Yangi maxfiy so&apos;z (Parol)
                </label>
                <input
                  type="password"
                  value={profileNewPassword}
                  onChange={(e) => setProfileNewPassword(e.target.value)}
                  placeholder="O'zgartirmaslik uchun bo'sh qoldiring (kamida 6 ta belgi)"
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-gray-300 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-burgundy"
                />
              </div>

              {profileSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Profil va parolingiz muvaffaqiyatli yangilandi!</span>
                </div>
              )}

              {profileError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full sm:w-auto px-6 py-3 bg-burgundy hover:bg-burgundy-light text-ivory text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-academic transition-colors disabled:opacity-50"
              >
                {savingProfile ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saqlanmoqda...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-gold" />
                    <span>Profilni saqlash</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* TAB 6: ADMINISTRATORS ROSTER (SUPERADMIN ONLY) */}
        {activeTab === 'admins' && currentUser.role === 'superadmin' && (
          <div className="space-y-4">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gold/30 shadow-academic space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-academic text-base sm:text-lg font-bold text-burgundy-dark">
                    {t.admin.adminsManagement.title}
                  </h3>
                  <p className="text-xs text-gray-600 font-light">
                    {t.admin.adminsManagement.subtitle}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setAdminError(null);
                    setCreateAdminModal(true);
                  }}
                  className="bg-gold hover:bg-gold-light text-burgundy-dark font-bold px-4 py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.admin.adminsManagement.createAdmin}</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-gray-700">
                  <thead className="bg-surface-50 text-burgundy-dark font-bold uppercase text-[11px] border-b border-gray-200">
                    <tr>
                      <th className="py-3 px-4">{t.admin.adminsManagement.thName}</th>
                      <th className="py-3 px-4">{t.admin.adminsManagement.thEmail}</th>
                      <th className="py-3 px-4">{t.admin.adminsManagement.thRole}</th>
                      <th className="py-3 px-4">{t.admin.adminsManagement.thStatus}</th>
                      <th className="py-3 px-4 text-right">Amallar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {adminUsers.map((admin) => (
                      <tr key={admin.id} className="hover:bg-gray-50">
                        <td className="py-3 px-4 font-bold text-gray-900">{admin.full_name}</td>
                        <td className="py-3 px-4 font-mono">{admin.email}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              admin.role === 'superadmin'
                                ? 'bg-burgundy text-ivory'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {admin.role}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              admin.is_active
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {admin.is_active
                              ? t.admin.adminsManagement.active
                              : t.admin.adminsManagement.inactive}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {admin.role !== 'superadmin' && (
                            <div className="inline-flex items-center gap-3">
                              <button
                                onClick={() => handleToggleAdminStatus(admin.id)}
                                className="text-xs text-burgundy hover:underline font-semibold"
                              >
                                {t.admin.adminsManagement.toggleStatus}
                              </button>
                              <button
                                onClick={() => handleDeleteAdmin(admin)}
                                title={t.admin.adminsManagement.deleteAdmin}
                                className="text-xs text-red-600 hover:underline font-semibold inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                {t.admin.adminsManagement.deleteAdmin}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: AUDIT LOGS (SUPERADMIN ONLY) */}
        {activeTab === 'auditLogs' && currentUser.role === 'superadmin' && (
          <div className="space-y-4">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gold/30 shadow-academic space-y-4">
              <div>
                <h3 className="font-academic text-base sm:text-lg font-bold text-burgundy-dark">
                  {t.admin.auditLogs.title}
                </h3>
                <p className="text-xs text-gray-600 font-light">{t.admin.auditLogs.subtitle}</p>
              </div>

              <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                <table className="w-full text-left text-xs text-gray-700">
                  <thead className="bg-surface-50 text-burgundy-dark font-bold uppercase text-[11px] border-b border-gray-200 sticky top-0">
                    <tr>
                      <th className="py-3 px-4">{t.admin.auditLogs.thTime}</th>
                      <th className="py-3 px-4">{t.admin.auditLogs.thAdmin}</th>
                      <th className="py-3 px-4">{t.admin.auditLogs.thAction}</th>
                      <th className="py-3 px-4">{t.admin.auditLogs.thEntity}</th>
                      <th className="py-3 px-4">{t.admin.auditLogs.thDetails}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-mono text-[11px]">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="py-2.5 px-4 text-gray-500 whitespace-nowrap">
                          {new Date(log.created_at).toLocaleTimeString()}{' '}
                          {new Date(log.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 px-4 text-burgundy font-medium">{log.admin_email}</td>
                        <td className="py-2.5 px-4 font-bold text-gray-900">{log.action}</td>
                        <td className="py-2.5 px-4 text-gray-600">{log.entity_type}</td>
                        <td className="py-2.5 px-4 text-gray-600 max-w-sm truncate">
                          {log.details}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: CREATE NEW SESSION */}
      {createSessionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 border border-gold/40 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-academic text-base sm:text-lg font-bold text-burgundy-dark flex items-center gap-2">
                <Calendar className="w-5 h-5 text-gold-dark" />
                <span>Yangi sessiya yaratish</span>
              </h4>
              <button
                onClick={() => setCreateSessionModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSession} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Sessiya mavzusi / nomi (O&apos;zbekcha) *
                </label>
                <input
                  type="text"
                  required
                  value={newSessTitleUz}
                  onChange={(e) => setNewSessTitleUz(e.target.value)}
                  placeholder="Masalan: Erkin Muloqot: Kelajak Texnologiyalari"
                  className="w-full px-3 py-2 bg-surface-50 border border-gray-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Sessiya mavzusi (Inglizcha)
                </label>
                <input
                  type="text"
                  value={newSessTitleEn}
                  onChange={(e) => setNewSessTitleEn(e.target.value)}
                  placeholder="e.g. Daily Conversation: Future Technologies"
                  className="w-full px-3 py-2 bg-surface-50 border border-gray-300 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Format *</label>
                  <select
                    value={newSessFormat}
                    onChange={(e) => setNewSessFormat(e.target.value as any)}
                    className="w-full px-3 py-2 bg-surface-50 border border-gray-300 rounded-lg text-xs"
                  >
                    <option value="offline">Offline (Akademik zal)</option>
                    <option value="online">Online (Tez kunda)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Daraja *</label>
                  <select
                    value={newSessLevel}
                    onChange={(e) => setNewSessLevel(e.target.value as any)}
                    className="w-full px-3 py-2 bg-surface-50 border border-gray-300 rounded-lg text-xs"
                  >
                    <option value="all_levels">Hamma uchun</option>
                    <option value="pre_intermediate">B1</option>
                    <option value="upper_intermediate">B2</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Sana *</label>
                  <input
                    type="date"
                    required
                    value={newSessDate}
                    onChange={(e) => setNewSessDate(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-50 border border-gray-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Boshlanish vaqti *</label>
                  <input
                    type="time"
                    required
                    value={newSessTime}
                    onChange={(e) => setNewSessTime(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-50 border border-gray-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Davomiyligi (daqiqa)</label>
                  <input
                    type="number"
                    min={30}
                    max={240}
                    value={newSessDuration}
                    onChange={(e) => setNewSessDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-surface-50 border border-gray-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Jami o&apos;rinlar sig&apos;imi *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100}
                    value={newSessCapacity}
                    onChange={(e) => setNewSessCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-surface-50 border border-gray-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Manzil yoki Online havola *
                </label>
                <input
                  type="text"
                  required
                  value={newSessLocation}
                  onChange={(e) => setNewSessLocation(e.target.value)}
                  placeholder="FDTU 1-son akademik litsey yoki Google Meet havolasi"
                  className="w-full px-3 py-2 bg-surface-50 border border-gray-300 rounded-lg text-xs"
                />
              </div>

              {sessionError && (
                <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                  {sessionError}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateSessionModal(false)}
                  className="w-1/2 py-2.5 rounded-xl border border-gray-300 text-xs font-bold text-gray-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={creatingSession}
                  className="w-1/2 py-2.5 rounded-xl bg-burgundy hover:bg-burgundy-light text-ivory text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {creatingSession ? 'Yaratilmoqda...' : 'Sessiyani saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CONTACT OUTCOME LOGGING */}
      {contactModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 border border-gold/40 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h4 className="font-academic text-base sm:text-lg font-bold text-burgundy-dark flex items-center gap-2">
                <PhoneCall className="w-5 h-5 text-gold-dark" />
                <span>{t.admin.contact.title}</span>
              </h4>
              <button
                onClick={() => setContactModalApp(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-gray-600">
              Qatnashchi:{' '}
              <strong className="text-gray-900">{contactModalApp.student_name}</strong> (
              <a
                href={`tel:${contactModalApp.student_phone}`}
                className="text-burgundy font-mono font-bold"
              >
                {contactModalApp.student_phone}
              </a>
              )
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                  {t.admin.contact.statusLabel}
                </label>
                <select
                  value={contactStatus}
                  onChange={(e) => setContactStatus(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-gray-300 rounded-xl text-xs font-medium text-gray-900 focus:outline-none focus:ring-1 focus:ring-burgundy"
                >
                  <option value="not_contacted">{t.admin.contact.notContacted}</option>
                  <option value="contacted_successful">{t.admin.contact.successful}</option>
                  <option value="contacted_unreachable">{t.admin.contact.unreachable}</option>
                  <option value="follow_up_needed">{t.admin.contact.followUp}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                  {t.admin.contact.notesLabel}
                </label>
                <textarea
                  rows={3}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder={t.admin.contact.notesPlaceholder}
                  className="w-full p-3 bg-surface-50 border border-gray-300 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-burgundy"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setContactModalApp(null)}
                  className="w-1/2 py-2.5 rounded-xl border border-gray-300 text-xs font-bold text-gray-700 hover:bg-gray-50"
                >
                  Bekor qilish
                </button>
                <button
                  type="button"
                  disabled={savingContact}
                  onClick={handleSaveContact}
                  className="w-1/2 py-2.5 rounded-xl bg-burgundy hover:bg-burgundy-light text-ivory text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {savingContact ? 'Saqlanmoqda...' : t.admin.contact.save}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: REJECT APPLICATION & ATOMIC SEAT RELEASE */}
      {rejectModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 border border-red-300 shadow-2xl">
            <div className="flex items-center gap-3 text-red-700">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <h4 className="font-academic text-base font-bold text-gray-900">
                {t.admin.applications.confirmRejectTitle}
              </h4>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed font-normal">
              {t.admin.applications.confirmRejectDesc}
            </p>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                Rad etish sababi (ixtiyoriy)
              </label>
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Masalan: Telefon ko'tarmadi, boshqa vaqt so'radi..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRejectModalApp(null)}
                className="w-1/2 py-2.5 rounded-xl border border-gray-300 text-xs font-bold text-gray-700"
              >
                {t.admin.applications.cancel}
              </button>
              <button
                type="button"
                disabled={rejecting}
                onClick={handleConfirmReject}
                className="w-1/2 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors disabled:opacity-50"
              >
                {rejecting ? 'Bo\'shatilmoqda...' : 'Rad etish va o\'rinni bo\'shatish'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: PROVISION ADMIN (SUPERADMIN ONLY) */}
      {createAdminModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 border border-gold/40 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-academic text-base font-bold text-burgundy-dark">
                {t.admin.adminsManagement.createAdmin}
              </h4>
              <button
                onClick={() => setCreateAdminModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Admin to&apos;liq ismi
                </label>
                <input
                  type="text"
                  required
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Sanjar Karimov"
                  className="w-full px-3 py-2 bg-surface-50 border border-gray-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Email manzili (Login)
                </label>
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="coordinator@easylearn.club"
                  className="w-full px-3 py-2 bg-surface-50 border border-gray-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Maxfiy so&apos;z (parol)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newAdminPass}
                  onChange={(e) => setNewAdminPass(e.target.value)}
                  placeholder="Kamida 6 ta belgi"
                  className="w-full px-3 py-2 bg-surface-50 border border-gray-300 rounded-lg text-xs"
                />
              </div>

              {adminError && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                  {adminError}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateAdminModal(false)}
                  className="w-1/2 py-2.5 rounded-xl border border-gray-300 text-xs font-bold text-gray-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={creatingAdmin}
                  className="w-1/2 py-2.5 rounded-xl bg-burgundy hover:bg-burgundy-light text-ivory text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {creatingAdmin ? 'Yaratilmoqda...' : 'Admin yaratish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
