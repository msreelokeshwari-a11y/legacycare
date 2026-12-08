'use client';

import React, { useState } from 'react';
import { X, Lock, UserPlus, Sparkles } from 'lucide-react';
import { useAuth } from './AuthContext';
import { UserRole } from '@/lib/types';

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, login, register, demoUsers, switchRole } =
    useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('planner');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await login(email, password);
        if (!res.ok) {
          setError(res.error || 'Unable to sign in.');
        } else {
          setAuthModalOpen(false);
        }
      } else {
        const res = await register({ name, email, password, role, phone });
        if (!res.ok) {
          setError(res.error || 'Unable to register.');
        } else {
          setAuthModalOpen(false);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 no-print">
      <div className="w-full max-w-md rounded-2xl border border-[#E4DED3] bg-[#FAF8F4] p-6 shadow-xl">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-800">
              {mode === 'login' ? 'Sign In to LegacyCare' : 'Create an Account'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Use standard credentials or pick an instant demo persona below.
            </p>
          </div>
          <button
            onClick={() => setAuthModalOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-[#EFEAE0] transition"
            aria-label="Close authentication modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2 mb-4 rounded-xl bg-[#EFEAE0] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
              mode === 'login'
                ? 'bg-white text-[#3D5746] shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
              mode === 'register'
                ? 'bg-white text-[#3D5746] shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Priya Menon"
                  className="w-full rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#4F6F5B] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Account Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#4F6F5B] focus:outline-none"
                  >
                    <option value="planner">Planner</option>
                    <option value="nominee">Nominee / Family</option>
                    <option value="provider">Service Provider</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone (optional)
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="w-full rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#4F6F5B] focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@legacycare.demo"
              className="w-full rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#4F6F5B] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#4F6F5B] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#4F6F5B] py-2.5 text-sm font-medium text-white hover:bg-[#3D5746] disabled:opacity-60 transition"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <div className="mt-5 border-t border-[#E4DED3] pt-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-2.5">
            <Sparkles className="h-3.5 w-3.5 text-[#4F6F5B]" />
            <span>Instant Demo Switch (Password for all: demo123)</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {demoUsers.slice(0, 4).map((demo) => (
              <button
                key={demo.id}
                type="button"
                onClick={async () => {
                  await switchRole(demo.role, demo.id);
                  setAuthModalOpen(false);
                }}
                className="rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-left hover:border-[#4F6F5B] hover:bg-[#E9EFEA]/40 transition"
              >
                <div className="text-[11px] uppercase tracking-wider font-semibold text-[#4F6F5B]">
                  {demo.role}
                </div>
                <div className="text-xs font-medium text-slate-800 truncate">
                  {demo.name}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
