'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useLanguage } from '@/locales';
import { MapPin, Phone, Mail, Send } from 'lucide-react';
import { ClubSettings } from '@/types';

export const Footer: React.FC = () => {
  const { locale, t } = useLanguage();
  const [settings, setSettings] = useState<ClubSettings | null>(null);

  useEffect(() => {
    fetch('/api/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setSettings(data.settings);
        }
      })
      .catch((e) => console.error('Failed to load settings in footer:', e));
  }, []);

  const address = settings
    ? locale === 'uz'
      ? settings.address_uz
      : settings.address_en
    : t.footer.address;

  const phone = settings?.phone || t.footer.phone;
  const email = settings?.email || t.footer.email;
  const telegram = settings?.telegram || t.footer.telegram;

  return (
    <footer className="bg-burgundy-dark text-ivory border-t border-gold/25 pt-14 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-gold/20">
          {/* Brand Info */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-gold shadow-gold">
                <Image
                  src="/logo.jpg"
                  alt="Easy Learn Club Official"
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <span className="font-academic text-xl font-bold tracking-wider text-ivory block">
                  EASY LEARN CLUB
                </span>
                <span className="text-[10px] tracking-widest text-gold uppercase block -mt-1">
                  Speaking Club & Oratory
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-ivory/80 leading-relaxed max-w-sm font-light">
              {t.footer.brandDesc}
            </p>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="font-academic text-sm font-bold text-gold uppercase tracking-wider">
              {t.nav.activities}
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm text-ivory/80">
              <li>
                <a href="#home" className="hover:text-gold transition-colors">
                  {t.nav.home}
                </a>
              </li>
              <li>
                <a href="#activities" className="hover:text-gold transition-colors">
                  {t.nav.activities}
                </a>
              </li>
              <li>
                <Link href="/admin" className="hover:text-gold transition-colors">
                  {t.nav.admin}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details (Dynamically Admin Editable) */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="font-academic text-sm font-bold text-gold uppercase tracking-wider">
              {t.footer.contactTitle}
            </h4>
            <div className="space-y-2.5 text-xs sm:text-sm text-ivory/80">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <span>{address}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-gold shrink-0" />
                <a href={`tel:${phone.replace(/\s+/g, '')}`} className="hover:text-gold">
                  {phone}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-gold shrink-0" />
                <a href={`mailto:${email}`} className="hover:text-gold">
                  {email}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Send className="w-4 h-4 text-gold shrink-0" />
                <a
                  href={`https://t.me/${telegram.replace('@', '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-gold hover:underline"
                >
                  {telegram}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-ivory/60 gap-4">
          <p>{t.footer.copyright}</p>
          <div className="flex items-center gap-4 text-[11px] text-gold/70">
            <span>Free Academic Membership</span>
            <span>•</span>
            <span>All Levels Supported</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
