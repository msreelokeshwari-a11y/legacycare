'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Leaf,
  FileHeart,
  Users,
  Briefcase,
  ShieldCheck,
  LogIn,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { UserRole } from '@/lib/types';

const ROLE_META: Record<
  UserRole,
  { label: string; route: string; badgeClass: string }
> = {
  planner: {
    label: 'Planner',
    route: '/planner',
    badgeClass: 'bg-[#E9EFEA] text-[#3D5746] border-[#C5D6CA]',
  },
  nominee: {
    label: 'Nominee',
    route: '/nominee',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  provider: {
    label: 'Provider',
    route: '/provider',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  admin: {
    label: 'Admin',
    route: '/admin',
    badgeClass: 'bg-stone-100 text-stone-800 border-stone-300',
  },
};

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, switchRole, setAuthModalOpen } = useAuth();

  const navLinks = [
    { href: '/', label: 'Overview', icon: Leaf },
    { href: '/planner', label: 'Planner', icon: FileHeart },
    { href: '/nominee', label: 'Nominee View', icon: Users },
    { href: '/provider', label: 'Provider Portal', icon: Briefcase },
    { href: '/admin', label: 'Admin', icon: ShieldCheck },
  ];

  const handleRoleChange = async (nextRole: UserRole) => {
    await switchRole(nextRole);
    router.push(ROLE_META[nextRole].route);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4DED3] bg-[#FAF8F4]/95 backdrop-blur-md no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4F6F5B] text-white shadow-xs group-hover:bg-[#3D5746] transition">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <span className="font-serif-display text-lg font-semibold tracking-tight text-slate-800 block leading-none">
              LegacyCare
            </span>
            <span className="text-[11px] text-slate-500 tracking-wide">
              Dignified End-of-Life Planning
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 rounded-xl bg-[#F3EFE6] p-1 border border-[#E4DED3]">
          {navLinks.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-white text-[#3D5746] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center">
            <span className="hidden lg:inline text-[11px] text-slate-500 mr-2">
              Demo Role:
            </span>
            <div className="relative">
              <select
                aria-label="Switch active demo role"
                value={user?.role ?? 'planner'}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                className={`appearance-none rounded-xl border pl-3 pr-8 py-1.5 text-xs font-semibold cursor-pointer focus:outline-none transition ${
                  ROLE_META[user?.role ?? 'planner'].badgeClass
                }`}
              >
                <option value="planner">Planner ({user?.role === 'planner' ? user.name.split(' ')[0] : 'Ananya'})</option>
                <option value="nominee">Nominee ({user?.role === 'nominee' ? user.name.split(' ')[0] : 'Rohan'})</option>
                <option value="provider">Provider ({user?.role === 'provider' ? user.name.split(' ')[0] : 'Meera'})</option>
                <option value="admin">Admin ({user?.role === 'admin' ? user.name.split(' ')[0] : 'Dr. Kavita'})</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-600" />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-[#E4DED3] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#4F6F5B] hover:text-[#3D5746] transition"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {user ? user.name.split(' ')[0] : 'Sign In'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile navigation bar */}
      <div className="flex md:hidden items-center gap-1 overflow-x-auto px-4 pb-2.5">
        {navLinks.map((item) => {
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium border transition ${
                active
                  ? 'bg-[#4F6F5B] text-white border-[#4F6F5B]'
                  : 'bg-white text-slate-600 border-[#E4DED3]'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
