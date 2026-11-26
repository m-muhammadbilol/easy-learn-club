'use client';

import React from 'react';
import { useLanguage } from '@/locales';
import { MessageSquare, Users2, Laptop2, ShieldCheck } from 'lucide-react';

export const Benefits: React.FC = () => {
  const { t } = useLanguage();

  const cards = [
    {
      icon: MessageSquare,
      title: t.benefits.card1_title,
      desc: t.benefits.card1_desc,
    },
    {
      icon: Users2,
      title: t.benefits.card2_title,
      desc: t.benefits.card2_desc,
    },
    {
      icon: Laptop2,
      title: t.benefits.card3_title,
      desc: t.benefits.card3_desc,
    },
    {
      icon: ShieldCheck,
      title: t.benefits.card4_title,
      desc: t.benefits.card4_desc,
    },
  ];

  return (
    <section className="py-16 sm:py-24 bg-surface-50 border-b border-ivory-dark/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12 sm:mb-16">
          <h2 className="font-academic text-2xl sm:text-4xl font-bold text-burgundy-dark tracking-tight">
            {t.benefits.title}
          </h2>
          <p className="text-sm sm:text-base text-gray-700 font-light">
            {t.benefits.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {cards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-xl p-6 sm:p-7 border border-gold/30 shadow-academic hover:shadow-academic-lg transition-all duration-300 hover:-translate-y-1 group flex flex-col"
              >
                <div className="w-12 h-12 rounded-lg bg-burgundy/5 border border-gold/40 flex items-center justify-center text-burgundy mb-5 group-hover:bg-burgundy group-hover:text-gold transition-colors">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-academic text-lg font-bold text-burgundy-dark mb-2.5">
                  {card.title}
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed font-normal">
                  {card.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
