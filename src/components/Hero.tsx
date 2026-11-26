'use client';

import React from 'react';
import Image from 'next/image';
import { useLanguage } from '@/locales';
import { Sparkles, ArrowRight, Users, CalendarCheck, Star } from 'lucide-react';

interface HeroProps {
  onOpenRegisterModal: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onOpenRegisterModal }) => {
  const { t } = useLanguage();

  return (
    <section id="home" className="relative overflow-hidden bg-gradient-to-b from-burgundy-dark via-burgundy to-burgundy-dark text-ivory pt-12 pb-20 sm:pt-20 sm:pb-28 border-b border-gold/20">
      {/* Decorative subtle ambient academic radial glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gold/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[300px] bg-black/30 rounded-full blur-2xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Messaging & CTAs */}
          <div className="lg:col-span-7 text-center lg:text-left space-y-6 sm:space-y-8">
            {/* Academic Season Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gold/15 border border-gold/40 text-gold text-xs sm:text-sm font-semibold tracking-wide">
              <Sparkles className="w-4 h-4 text-gold animate-pulse" />
              <span>{t.hero.badge}</span>
            </div>

            {/* Main Headline */}
            <h1 className="font-academic text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.15]">
              {t.hero.title}
            </h1>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
              <button
                onClick={onOpenRegisterModal}
                className="w-full sm:w-auto bg-gold hover:bg-gold-light text-burgundy-dark font-bold px-8 py-3.5 rounded-xl shadow-gold hover:shadow-2xl transition-all duration-200 transform hover:-translate-y-0.5 flex items-center justify-center gap-2.5 text-base"
              >
                <span>{t.hero.ctaRegister}</span>
                <ArrowRight className="w-5 h-5 text-burgundy" />
              </button>

              <a
                href="#activities"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl border border-gold/50 text-ivory hover:text-gold hover:border-gold hover:bg-gold/10 transition-all text-center font-medium text-base"
              >
                {t.hero.ctaExplore}
              </a>
            </div>
          </div>

          {/* Right Column: Crest Emblem Presentation */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative group w-72 sm:w-96 aspect-square rounded-2xl p-6 bg-gradient-to-b from-burgundy-dark/80 to-black/60 border border-gold/30 shadow-academic-lg flex flex-col items-center justify-center">
              <div className="relative w-56 h-56 sm:w-72 sm:h-72 rounded-full overflow-hidden border-4 border-gold shadow-gold">
                <Image
                  src="/logo.jpg"
                  alt="Easy Learn Club Official Emblem"
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                  priority
                />
              </div>

              <div className="mt-4 text-center">
                <p className="font-academic text-lg font-bold text-gold tracking-wide">
                  EASY LEARN CLUB
                </p>
                <p className="text-xs text-ivory/70 uppercase tracking-widest mt-0.5">
                  Farg'ona • Speaking Forum
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
