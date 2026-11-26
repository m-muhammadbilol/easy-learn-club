'use client';

import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/locales';
import { ClubSession } from '@/types';
import {
  X,
  Sparkles,
  Calendar,
  Clock,
  Phone,
  User,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Copy,
  Check,
} from 'lucide-react';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedSession?: ClubSession | null;
  onSuccess?: () => void;
}

export const RegistrationModal: React.FC<RegistrationModalProps> = ({
  isOpen,
  onClose,
  preselectedSession,
  onSuccess,
}) => {
  const { locale, t } = useLanguage();

  const [availableSessions, setAvailableSessions] = useState<ClubSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('+998 ');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    applicationId: string;
    studentName: string;
    remainingCapacity: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // Load sessions if not preselected
      const loadSessions = () =>
        fetch('/api/sessions', { cache: 'no-store' })
          .then((res) => res.json())
          .then((data) => {
            if (data.success) {
              setAvailableSessions(data.sessions);
              if (preselectedSession) {
                setSelectedSessionId(preselectedSession.id);
              } else if (data.sessions.length > 0) {
                // Select the first available session without replacing a user's choice.
                const openOne = data.sessions.find(
                  (s: ClubSession) => s.available_capacity > 0 && s.status === 'open'
                );
                if (openOne) setSelectedSessionId((current) => current || openOne.id);
              }
            }
          })
          .catch(console.error);
      loadSessions();
      const intervalId = window.setInterval(() => {
        if (document.visibilityState === 'visible') loadSessions();
      }, 30_000);

      // Reset form states
      setErrorMsg(null);
      setSuccessData(null);
      return () => window.clearInterval(intervalId);
    }
  }, [isOpen, preselectedSession]);

  if (!isOpen) return null;

  const currentSelectedSession =
    availableSessions.find((s) => s.id === selectedSessionId) || preselectedSession;

  const handlePhoneChange = (val: string) => {
    // Keep +998 prefix intact
    if (!val.startsWith('+998')) {
      setPhone('+998 ');
      return;
    }
    setPhone(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedSessionId) {
      setErrorMsg(t.registration.errors.sessionRequired);
      return;
    }

    if (!fullName.trim() || fullName.trim().length < 3) {
      setErrorMsg(t.registration.errors.nameRequired);
      return;
    }

    const parsedAge = parseInt(age, 10);
    if (isNaN(parsedAge) || parsedAge < 10 || parsedAge > 100) {
      setErrorMsg(t.registration.errors.ageInvalid);
      return;
    }

    const cleanedPhone = phone.replace(/[\s\(\)\-]/g, '');
    if (cleanedPhone.length < 12) {
      setErrorMsg(t.registration.errors.phoneInvalid);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: selectedSessionId,
          studentName: fullName.trim(),
          studentAge: parsedAge,
          studentPhone: phone.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (data.error === 'CAPACITY_FULL') {
          setErrorMsg(t.registration.errors.sessionFull);
        } else {
          setErrorMsg(data.message || t.registration.errors.genericError);
        }
        return;
      }

      // Successful atomic reservation
      setSuccessData({
        applicationId: data.applicationId,
        studentName: fullName.trim(),
        remainingCapacity: data.remainingCapacity,
      });

      if (onSuccess) onSuccess();
    } catch (err: any) {
      setErrorMsg(t.registration.errors.genericError);
    } finally {
      setLoading(false);
    }
  };

  const copyId = () => {
    if (successData?.applicationId) {
      navigator.clipboard.writeText(successData.applicationId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gold/40 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-burgundy-dark via-burgundy to-burgundy-dark px-6 py-5 text-ivory flex items-center justify-between border-b border-gold/20">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-gold animate-pulse" />
            <h3 className="font-academic text-lg sm:text-xl font-bold tracking-wide">
              {successData ? t.registration.successTitle : t.registration.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-ivory/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-7 max-h-[85vh] overflow-y-auto">
          {successData ? (
            /* Success confirmation card */
            <div className="space-y-6 text-center py-3">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center border-2 border-emerald-300">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <h4 className="font-academic text-xl font-bold text-burgundy-dark">
                  {successData.studentName}, arizangiz qabul qilindi!
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed font-normal">
                  {t.registration.successMessage}
                </p>
              </div>

              {/* Reference ID card */}
              <div className="bg-surface-50 border border-gold/40 rounded-xl p-4 flex items-center justify-between text-left">
                <div>
                  <span className="text-[11px] font-bold uppercase text-gray-500 tracking-wider">
                    {t.registration.reservationId}
                  </span>
                  <div className="font-mono text-sm font-bold text-burgundy mt-0.5">
                    {successData.applicationId}
                  </div>
                </div>
                <button
                  onClick={copyId}
                  className="px-3 py-1.5 rounded-lg border border-gold/40 hover:bg-gold/20 text-xs font-semibold text-burgundy flex items-center gap-1.5 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Nusxalandi</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Nusxa olish</span>
                    </>
                  )}
                </button>
              </div>

              <button
                onClick={onClose}
                className="w-full bg-burgundy hover:bg-burgundy-light text-ivory font-bold py-3 rounded-xl shadow-academic transition-colors"
              >
                {t.registration.close}
              </button>
            </div>
          ) : (
            /* Registration Form */
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Selected Session Pill / Selector */}
              <div>
                <label className="block text-xs font-bold text-burgundy-dark uppercase tracking-wider mb-2">
                  {t.registration.selectedSession}
                </label>
                {availableSessions.length > 0 ? (
                  <select
                    value={selectedSessionId}
                    onChange={(e) => setSelectedSessionId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-surface-50 border border-gold/50 rounded-xl text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-burgundy"
                  >
                    {availableSessions.map((s) => {
                      const isFull = s.available_capacity <= 0;
                      const isOnline = s.format === 'online';
                      return (
                        <option key={s.id} value={s.id} disabled={isFull || isOnline}>
                          {locale === 'uz' ? s.title_uz : s.title_en} — {s.session_date} (
                          {isOnline ? 'Online — Tez kunda' : isFull ? 'To\'lgan' : `${s.available_capacity} ta bo'sh o'rin`})
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-500">
                    Sessiyalar yuklanmoqda...
                  </div>
                )}

                {/* Session preview info */}
                {currentSelectedSession && (
                  <div className="mt-2.5 p-3 rounded-lg bg-surface-50 border border-gold/20 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-700">
                    <div className="flex items-center gap-1 font-semibold text-burgundy">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{currentSelectedSession.session_date}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{currentSelectedSession.start_time}</span>
                    </div>
                    <div className="font-bold text-emerald-700 ml-auto">
                      {currentSelectedSession.available_capacity} ta o&apos;rin mavjud
                    </div>
                  </div>
                )}
              </div>

              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  {t.registration.fullNameLabel} <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t.registration.fullNamePlaceholder}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-burgundy focus:border-transparent transition-all"
                  />
                </div>
              </div>

              {/* Age & Phone in Responsive Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-4">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {t.registration.ageLabel} <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={10}
                    max={100}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder={t.registration.agePlaceholder}
                    className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-burgundy focus:border-transparent transition-all"
                  />
                </div>

                <div className="sm:col-span-8">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {t.registration.phoneLabel} <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Phone className="w-4 h-4" />
                    </div>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      placeholder={t.registration.phonePlaceholder}
                      className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-burgundy focus:border-transparent transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Error Alert */}
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span className="font-medium">{errorMsg}</span>
                </div>
              )}

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gold hover:bg-gold-light text-burgundy-dark font-bold py-3.5 rounded-xl shadow-gold hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t.registration.submitting}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>{t.registration.submitButton}</span>
                  </>
                )}
              </button>

              <p className="text-[11px] text-gray-500 text-center font-normal">
                Qatnashish mutlaqo bepul. Joylar soni qat&apos;iy cheklangan.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
