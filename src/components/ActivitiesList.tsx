'use client';

import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/locales';
import { ClubSession, ClubFormat, EnglishLevel } from '@/types';
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Users,
  CheckCircle2,
  AlertCircle,
  Filter,
  Sparkles,
} from 'lucide-react';

interface ActivitiesListProps {
  onSelectSession: (session: ClubSession) => void;
}

export const ActivitiesList: React.FC<ActivitiesListProps> = ({ onSelectSession }) => {
  const { locale, t } = useLanguage();
  const [sessions, setSessions] = useState<ClubSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [formatFilter, setFormatFilter] = useState<'all' | ClubFormat>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | EnglishLevel>('all');

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/sessions');
      const data = await res.json();
      if (data.success) {
        setSessions(data.sessions);
      }
    } catch (err) {
      console.error('Failed to fetch sessions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const filtered = sessions.filter((s) => {
    if (formatFilter !== 'all' && s.format !== formatFilter) return false;
    if (levelFilter !== 'all' && s.level !== levelFilter) return false;
    return true;
  });

  return (
    <section id="activities" className="py-16 sm:py-24 bg-white border-b border-ivory-dark/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-10 sm:mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-burgundy/10 text-burgundy text-xs font-semibold tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Easy Learn Club Schedule</span>
          </div>
          <h2 className="font-academic text-2xl sm:text-4xl font-bold text-burgundy-dark tracking-tight">
            {t.activities.title}
          </h2>
          <p className="text-sm sm:text-base text-gray-600 font-light">
            {t.activities.subtitle}
          </p>
        </div>

        {/* Filters Bar */}
        <div className="bg-surface-50 border border-gold/30 rounded-xl p-4 sm:p-5 mb-8 sm:mb-12 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-burgundy-dark font-semibold text-sm">
            <Filter className="w-4 h-4 text-gold-dark" />
            <span>{t.activities.filterFormat}:</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Format filter */}
            <div className="flex rounded-lg border border-gold/40 p-0.5 bg-white text-xs font-medium">
              <button
                onClick={() => setFormatFilter('all')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  formatFilter === 'all'
                    ? 'bg-burgundy text-ivory font-bold shadow-sm'
                    : 'text-gray-700 hover:text-burgundy'
                }`}
              >
                {t.activities.allFormats}
              </button>
              <button
                onClick={() => setFormatFilter('offline')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  formatFilter === 'offline'
                    ? 'bg-burgundy text-ivory font-bold shadow-sm'
                    : 'text-gray-700 hover:text-burgundy'
                }`}
              >
                Offline
              </button>
              <button
                onClick={() => setFormatFilter('online')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  formatFilter === 'online'
                    ? 'bg-burgundy text-ivory font-bold shadow-sm'
                    : 'text-gray-700 hover:text-burgundy'
                }`}
              >
                Online (Tez kunda)
              </button>
            </div>

            {/* Level filter */}
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as any)}
              className="px-3 py-1.5 bg-white border border-gold/40 rounded-lg text-xs font-medium text-gray-800 focus:outline-none focus:ring-1 focus:ring-burgundy"
            >
              <option value="all">{t.activities.allLevels}</option>
              <option value="beginner">{t.activities.levels.beginner}</option>
              <option value="elementary">{t.activities.levels.elementary}</option>
              <option value="pre_intermediate">{t.activities.levels.pre_intermediate}</option>
              <option value="intermediate">{t.activities.levels.intermediate}</option>
              <option value="upper_intermediate">{t.activities.levels.upper_intermediate}</option>
              <option value="advanced">{t.activities.levels.advanced}</option>
            </select>
          </div>
        </div>

        {/* Sessions Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 bg-gray-100 rounded-xl border border-gray-200" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 bg-surface-50 rounded-xl border border-dashed border-gold/40 p-8">
            <AlertCircle className="w-10 h-10 text-gold-dark mx-auto mb-3 opacity-60" />
            <p className="text-gray-600 font-medium">Ushbu parametrlar bo&apos;yicha sessiyalar topilmadi.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filtered.map((session) => {
              const isFull = session.available_capacity <= 0 || session.status === 'full';
              const isAlmostFull = session.available_capacity > 0 && session.available_capacity <= 2;
              const title = locale === 'uz' ? session.title_uz : session.title_en;
              const activityDesc =
                session.activity &&
                (locale === 'uz' ? session.activity.description_uz : session.activity.description_en);

              return (
                <div
                  key={session.id}
                  className={`bg-white rounded-2xl border transition-all duration-300 flex flex-col justify-between overflow-hidden ${
                    isFull
                      ? 'border-gray-200 opacity-80 bg-gray-50/50'
                      : 'border-gold/30 hover:border-gold shadow-academic hover:shadow-academic-lg hover:-translate-y-1'
                  }`}
                >
                  <div className="p-6 sm:p-7 space-y-4">
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider ${
                          session.format === 'online'
                            ? 'bg-purple-50 text-purple-800 border border-purple-200'
                            : 'bg-burgundy/10 text-burgundy border border-burgundy/20'
                        }`}
                      >
                        {session.format === 'online' ? (
                          <>
                            <Video className="w-3.5 h-3.5" />
                            <span>Online • Tez kunda</span>
                          </>
                        ) : (
                          <>
                            <MapPin className="w-3.5 h-3.5" />
                            <span>Offline</span>
                          </>
                        )}
                      </span>

                      <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-gold/15 text-burgundy-dark border border-gold/40">
                        {t.activities.levels[session.level]}
                      </span>
                    </div>

                    {/* Session Title */}
                    <h3 className="font-academic text-lg sm:text-xl font-bold text-burgundy-dark leading-snug">
                      {title}
                    </h3>

                    {/* Description preview */}
                    {activityDesc && (
                      <p className="text-xs text-gray-600 line-clamp-2 font-normal leading-relaxed">
                        {activityDesc}
                      </p>
                    )}

                    {/* Metadata Details */}
                    <div className="space-y-2 pt-2 border-t border-gray-100 text-xs text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gold-dark shrink-0" />
                        <span className="font-medium text-gray-800">{session.session_date}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-gold-dark shrink-0" />
                        <span>
                          {session.start_time} ({session.duration_minutes} {t.activities.minutes})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {session.format === 'online' ? (
                          <Video className="w-4 h-4 text-gold-dark shrink-0" />
                        ) : (
                          <MapPin className="w-4 h-4 text-gold-dark shrink-0" />
                        )}
                        <span className="truncate">{session.location_or_link}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Capacity & Booking */}
                  <div className="p-6 sm:p-7 pt-0 space-y-3">
                    {/* Real-time Capacity Indicator */}
                    <div className="bg-surface-50 rounded-xl p-3 border border-gold/20 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs">
                        <Users className="w-4 h-4 text-burgundy" />
                        <span className="text-gray-700 font-medium">
                          {session.reserved_capacity} / {session.total_capacity} band
                        </span>
                      </div>

                      {isFull ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 bg-red-100/80 px-2.5 py-0.5 rounded-full">
                          <AlertCircle className="w-3.5 h-3.5" />
                          {t.activities.sessionFull}
                        </span>
                      ) : isAlmostFull ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full animate-pulse">
                          <span>{session.available_capacity} {t.activities.seatsLeft}!</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{session.available_capacity} {t.activities.seatsAvailable}</span>
                        </span>
                      )}
                    </div>

                    {/* Action Button */}
                    <button
                      disabled={isFull || session.format === 'online'}
                      onClick={() => onSelectSession(session)}
                      className={`w-full py-3 rounded-xl font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
                        session.format === 'online'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200 cursor-not-allowed'
                          : isFull
                          ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                          : 'bg-burgundy hover:bg-burgundy-light text-ivory hover:text-white shadow-academic hover:shadow-gold'
                      }`}
                    >
                      {session.format === 'online'
                        ? 'Online • Tez kunda (Soon)'
                        : isFull
                        ? t.activities.sessionFull
                        : t.activities.registerNow}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
