'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useLanguage } from '@/locales';
import { Globe, Menu, X, Shield, Calendar, Sparkles } from 'lucide-react';

interface NavbarProps {
  onOpenRegisterModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenRegisterModal }) => {
  const { locale, setLocale, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleLanguage = () => {
    setLocale(locale === 'uz' ? 'en' : 'uz');
  };

  return (
    <header className="sticky top-0 z-40 bg-burgundy-dark/95 backdrop-blur-md border-b border-gold/20 text-ivory transition-all shadow-academic">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo & Brand Title */}
          <Link href="/" className="flex items-center gap-3.5 group">
            <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-gold shadow-gold transition-transform group-hover:scale-105">
              <Image
                src="/logo.jpg"
                alt="Easy Learn Club Official Crest"
                fill
                className="object-cover"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="font-academic text-xl sm:text-2xl font-bold tracking-wider text-ivory group-hover:text-gold transition-colors">
                EASY LEARN CLUB
              </span>
              <span className="text-[10px] tracking-widest text-gold/80 uppercase font-sans -mt-0.5">
                Speaking & Oratory
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            <Link
              href="#home"
              className="text-ivory hover:text-gold transition-colors py-1 relative after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-gold after:scale-x-0 hover:after:scale-x-100 after:transition-transform"
            >
              {t.nav.home}
            </Link>
            <Link
              href="#activities"
              className="text-ivory hover:text-gold transition-colors py-1 relative after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-gold after:scale-x-0 hover:after:scale-x-100 after:transition-transform"
            >
              {t.nav.activities}
            </Link>
            <Link
              href="/admin"
              className="text-gold/80 hover:text-gold flex items-center gap-1.5 transition-colors text-xs uppercase tracking-wider bg-black/20 px-3 py-1.5 rounded-full border border-gold/30 hover:border-gold"
            >
              <Shield className="w-3.5 h-3.5 text-gold" />
              {t.nav.admin}
            </Link>
          </nav>

          {/* Action Buttons: Language Selector & Register CTA */}
          <div className="hidden md:flex items-center gap-4">
            {/* Language Switcher */}
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/40 text-ivory hover:border-gold hover:bg-gold/10 transition-colors text-xs font-semibold"
              title="Switch Language (UZ / EN)"
              aria-label="Switch Language"
            >
              <Globe className="w-3.5 h-3.5 text-gold" />
              <span>{locale.toUpperCase()}</span>
            </button>

            {/* Instant Reserve CTA */}
            <button
              onClick={onOpenRegisterModal}
              className="bg-gold hover:bg-gold-light text-burgundy-dark font-semibold px-5 py-2.5 rounded-lg text-sm shadow-gold hover:shadow-lg transition-all duration-200 transform hover:-translate-y-0.5 flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-burgundy" />
              <span>{t.nav.register}</span>
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={toggleLanguage}
              className="px-2.5 py-1.5 rounded-md border border-gold/40 text-xs font-bold text-ivory mr-1"
            >
              {locale.toUpperCase()}
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-ivory hover:text-gold rounded-lg focus:outline-none"
              aria-label="Toggle Navigation"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-burgundy-dark border-b border-gold/20 px-4 pt-3 pb-6 space-y-4 animate-fade-in shadow-2xl">
          <div className="flex flex-col space-y-3 font-medium text-base">
            <Link
              href="#home"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md hover:bg-gold/10 hover:text-gold transition-colors"
            >
              {t.nav.home}
            </Link>
            <Link
              href="#activities"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md hover:bg-gold/10 hover:text-gold transition-colors"
            >
              {t.nav.activities}
            </Link>
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md text-gold hover:bg-gold/10 flex items-center gap-2"
            >
              <Shield className="w-4 h-4 text-gold" />
              {t.nav.admin}
            </Link>
          </div>

          <div className="pt-2 border-t border-gold/20">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenRegisterModal();
              }}
              className="w-full bg-gold hover:bg-gold-light text-burgundy-dark font-bold py-3 rounded-lg text-center flex items-center justify-center gap-2 shadow-gold"
            >
              <Calendar className="w-4 h-4" />
              <span>{t.nav.register}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
