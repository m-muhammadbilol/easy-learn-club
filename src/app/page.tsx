'use client';

import React, { useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { Hero } from '@/components/Hero';
import { Benefits } from '@/components/Benefits';
import { ActivitiesList } from '@/components/ActivitiesList';
import { RegistrationModal } from '@/components/RegistrationModal';
import { Footer } from '@/components/Footer';
import { ClubSession } from '@/types';

export default function HomePage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<ClubSession | null>(null);

  const handleOpenRegister = (session?: ClubSession) => {
    setSelectedSession(session || null);
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-50 selection:bg-burgundy selection:text-ivory">
      <Navbar onOpenRegisterModal={() => handleOpenRegister()} />

      <main className="flex-grow">
        <Hero onOpenRegisterModal={() => handleOpenRegister()} />
        <Benefits />
        <ActivitiesList onSelectSession={(session) => handleOpenRegister(session)} />
      </main>

      <Footer />

      <RegistrationModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        preselectedSession={selectedSession}
        onSuccess={() => {
          // optionally refresh data
        }}
      />
    </div>
  );
}
