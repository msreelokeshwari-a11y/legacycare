'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  FileHeart,
  Users,
  Briefcase,
  ShieldCheck,
  HeartHandshake,
  Sparkles,
  CheckCircle2,
  Lock,
  CalendarHeart,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { UserRole } from '@/lib/types';

interface DemoCard {
  role: UserRole;
  title: string;
  persona: string;
  route: string;
  description: string;
  highlights: string[];
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}

const DEMO_CARDS: DemoCard[] = [
  {
    role: 'planner',
    title: 'Planner Workspace',
    persona: 'Demo as Ananya Sharma',
    route: '/planner',
    description:
      'Document personal ceremony wishes, select verified care providers, estimate costs, and assign a trusted family nominee.',
    highlights: [
      'Multi-faith ritual templates',
      'Live Estimated Budget Calculator',
      'Nominee access code generator',
    ],
    icon: FileHeart,
    accentClass: 'bg-[#E9EFEA] text-[#3D5746]',
  },
  {
    role: 'nominee',
    title: 'Nominee & Family View',
    persona: 'Demo as Rohan Sharma (Code: LC-4829)',
    route: '/nominee',
    description:
      'Unlock a loved one’s finalized plan via access code to view printable wishes, provider contacts, and an execution checklist.',
    highlights: [
      'Printable & downloadable summary',
      'Direct provider call & email cards',
      'Step-by-step execution checklist',
    ],
    icon: Users,
    accentClass: 'bg-amber-50 text-amber-800',
  },
  {
    role: 'provider',
    title: 'Service Provider Portal',
    persona: 'Demo as Meera Krishnan (Shanti Memorial)',
    route: '/provider',
    description:
      'Review incoming planner requests, confirm or complete bookings, and manage transparent pricing & availability.',
    highlights: [
      'Pending / Confirmed / Completed workflow',
      'Transparent package pricing manager',
      'Instant availability toggles',
    ],
    icon: Briefcase,
    accentClass: 'bg-slate-100 text-slate-700',
  },
  {
    role: 'admin',
    title: 'Admin & Compliance Panel',
    persona: 'Demo as Dr. Kavita Nair',
    route: '/admin',
    description:
      'Monitor platform KPIs, verify incoming service providers, curate ritual categories, and resolve compliance logs.',
    highlights: [
      'Provider verification approval queue',
      'Dynamic ritual category management',
      'Compliance & escalation audit logs',
    ],
    icon: ShieldCheck,
    accentClass: 'bg-stone-200/80 text-stone-800',
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { switchRole } = useAuth();

  const handleEnterRole = async (role: UserRole, route: string) => {
    await switchRole(role);
    router.push(route);
  };

  return (
    <div className="bg-[#FAF8F4]">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E4DED3] bg-gradient-to-b from-[#F4EFE6] via-[#FAF8F4] to-[#FAF8F4]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-22">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D4DFD7] bg-[#E9EFEA] px-3.5 py-1.5 text-xs font-medium text-[#3D5746] mb-6">
              <HeartHandshake className="h-3.5 w-3.5" />
              Compassionate Advance Funeral &amp; Memorial Planning
            </div>

            <h1 className="font-serif-display text-4xl sm:text-5xl font-semibold tracking-tight text-slate-800 leading-[1.16]">
              Thoughtful preparation brings{' '}
              <span className="text-[#4F6F5B]">peace</span> to the ones you
              love.
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              LegacyCare gives individuals and families one calm, structured
              space to record cultural or secular ceremony wishes, coordinate
              verified funeral services with transparent pricing, and empower a
              trusted nominee when it matters most.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={() => handleEnterRole('planner', '/planner')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#4F6F5B] px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#3D5746] transition cursor-pointer"
              >
                Start Planning
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                href="/nominee"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8D1C5] bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 hover:border-[#4F6F5B] hover:text-[#3D5746] transition"
              >
                <Lock className="h-4 w-4 text-[#4F6F5B]" />
                Nominee Access (Code)
              </Link>
            </div>
          </div>

          {/* Trust Pillars */}
          <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-3 max-w-4xl mx-auto">
            {[
              {
                icon: CalendarHeart,
                title: 'Culturally Inclusive',
                desc: 'Tailored guidance for Hindu, Christian, Islamic, Sikh, and Secular ceremonies.',
              },
              {
                icon: CheckCircle2,
                title: 'Transparent Estimates',
                desc: 'Compare verified agencies, hearses, and florals upfront with zero hidden fees.',
              },
              {
                icon: Sparkles,
                title: 'Instant Family Clarity',
                desc: 'Nominees receive a private access code, printable summary, and execution checklist.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#E4DED3] bg-white/85 p-5 shadow-2xs"
                >
                  <div className="flex items-center gap-2.5 text-[#3D5746] font-semibold text-sm mb-1.5">
                    <Icon className="h-4 w-4" />
                    {item.title}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Role-Based Demo Entry Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4F6F5B]">
              Interactive MVP Demo
            </span>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-slate-800 mt-1">
              Explore Every Role in One Click
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Pre-loaded with realistic plans, verified providers, and pending
              workflows so you can test the entire ecosystem right away.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {DEMO_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.role}
                className="flex flex-col justify-between rounded-2xl border border-[#E4DED3] bg-white p-6 shadow-xs hover:border-[#B8CBBF] hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.accentClass}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-serif-display text-lg font-semibold text-slate-800">
                          {card.title}
                        </h3>
                        <p className="text-xs font-medium text-[#4F6F5B]">
                          {card.persona}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    {card.description}
                  </p>

                  <ul className="space-y-1.5 mb-6">
                    {card.highlights.map((h) => (
                      <li
                        key={h}
                        className="flex items-center gap-2 text-xs text-slate-600"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#4F6F5B] shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handleEnterRole(card.role, card.route)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#D4DFD7] bg-[#F6F9F7] px-4 py-2.5 text-sm font-semibold text-[#3D5746] hover:bg-[#4F6F5B] hover:text-white hover:border-[#4F6F5B] transition cursor-pointer"
                >
                  Enter as {card.role.charAt(0).toUpperCase() + card.role.slice(1)}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
