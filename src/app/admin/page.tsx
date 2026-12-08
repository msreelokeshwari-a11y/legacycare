'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  FileHeart,
  Briefcase,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Plus,
  RotateCcw,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import { formatDate } from '@/lib/format';
import {
  ComplianceLog,
  RitualCategory,
  ServiceProvider,
} from '@/lib/types';

interface AdminPayload {
  kpis: {
    totalPlans: number;
    finalizedPlans: number;
    verifiedProviders: number;
    pendingProviders: number;
    activeRequests: number;
    completedRequests: number;
    openEscalations: number;
  };
  providers: ServiceProvider[];
  rituals: RitualCategory[];
  logs: ComplianceLog[];
}

export default function AdminPanelPage() {
  const [data, setData] = useState<AdminPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [logFilter, setLogFilter] = useState<
    'All' | 'Open' | 'Escalation' | 'Warning'
  >('All');

  // Add Ritual Form
  const [ritualName, setRitualName] = useState('');
  const [ritualDesc, setRitualDesc] = useState('');
  const [ritualCustoms, setRitualCustoms] = useState('');

  // Add Escalation Note Form
  const [logMessage, setLogMessage] = useState('');
  const [logSeverity, setLogSeverity] =
    useState<ComplianceLog['severity']>('Escalation');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadAdmin = useCallback(async () => {
    try {
      const res = await fetch('/api/admin', { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as AdminPayload;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetch('/api/admin', { cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<AdminPayload>) : null))
      .then((json) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleProviderDecision = async (
    providerId: string,
    action: 'verify' | 'reject'
  ) => {
    const res = await fetch(`/api/providers/${providerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, actor: 'Dr. Kavita Nair (Admin)' }),
    });
    if (res.ok) {
      showToast(
        action === 'verify'
          ? 'Provider approved and verified.'
          : 'Provider verification rejected.'
      );
      await loadAdmin();
    }
  };

  const handleAddRitual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ritualName.trim()) return;
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add-ritual',
        name: ritualName,
        description: ritualDesc,
        defaultCustoms: ritualCustoms,
      }),
    });
    if (res.ok) {
      setRitualName('');
      setRitualDesc('');
      setRitualCustoms('');
      showToast('Added new ritual category.');
      await loadAdmin();
    }
  };

  const handleToggleRitual = async (ritualId: string) => {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle-ritual', ritualId }),
    });
    if (res.ok) {
      await loadAdmin();
    }
  };

  const handleResolveLog = async (logId: string) => {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'resolve-log', logId }),
    });
    if (res.ok) {
      await loadAdmin();
    }
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logMessage.trim()) return;
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add-log',
        message: logMessage,
        severity: logSeverity,
      }),
    });
    if (res.ok) {
      setLogMessage('');
      showToast('Compliance log recorded.');
      await loadAdmin();
    }
  };

  const handleResetDemo = async () => {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset-demo' }),
    });
    if (res.ok) {
      showToast('Demo database restored to fresh initial state.');
      await loadAdmin();
    }
  };

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-14 text-center text-sm text-slate-500">
        Loading Admin &amp; Governance Panel...
      </div>
    );
  }

  const pendingProviders = data.providers.filter((p) => p.status === 'Pending');
  const reviewedProviders = data.providers.filter(
    (p) => p.status !== 'Pending'
  );

  const filteredLogs = data.logs.filter((l) => {
    if (logFilter === 'Open') return !l.resolved;
    if (logFilter === 'Escalation') return l.severity === 'Escalation';
    if (logFilter === 'Warning') return l.severity === 'Warning';
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#4F6F5B]">
            Platform Governance
          </span>
          <h1 className="font-serif-display text-3xl font-semibold text-slate-800 mt-0.5">
            Admin &amp; Compliance Console
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Verify service partners, curate cultural ritual categories, and
            oversee compliance escalations.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDemo}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D1C5] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#4F6F5B] hover:text-[#3D5746] transition cursor-pointer self-start"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Data
        </button>
      </div>

      {toast && (
        <div className="rounded-xl border border-[#B8CBBF] bg-[#E9EFEA] px-4 py-3 text-sm font-medium text-[#3D5746]">
          {toast}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4DED3] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Total Funeral Plans</span>
            <FileHeart className="h-4 w-4 text-[#4F6F5B]" />
          </div>
          <div className="font-serif-display text-3xl font-bold text-slate-800">
            {data.kpis.totalPlans}
          </div>
          <div className="text-xs text-[#4F6F5B] mt-1 font-medium">
            {data.kpis.finalizedPlans} Finalized
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DED3] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Verified Providers</span>
            <ShieldCheck className="h-4 w-4 text-[#4F6F5B]" />
          </div>
          <div className="font-serif-display text-3xl font-bold text-slate-800">
            {data.kpis.verifiedProviders}
          </div>
          <div className="text-xs text-amber-700 mt-1 font-medium">
            {data.kpis.pendingProviders} Pending Review
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DED3] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Active Requests</span>
            <Briefcase className="h-4 w-4 text-[#4F6F5B]" />
          </div>
          <div className="font-serif-display text-3xl font-bold text-slate-800">
            {data.kpis.activeRequests}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {data.kpis.completedRequests} Completed
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DED3] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Open Compliance Alerts</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <div className="font-serif-display text-3xl font-bold text-slate-800">
            {data.kpis.openEscalations}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Requires review or resolution
          </div>
        </div>
      </div>

      {/* Provider Verification Queue */}
      <section className="rounded-2xl border border-[#E4DED3] bg-white p-6 shadow-2xs">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-serif-display text-xl font-semibold text-slate-800">
            Service Provider Verification Queue
          </h2>
          <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-800">
            {pendingProviders.length} Pending
          </span>
        </div>

        {pendingProviders.length === 0 ? (
          <div className="rounded-xl border border-[#E4DED3] bg-[#FAF8F4] p-4 text-xs text-slate-600">
            All provider applications have been reviewed.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 mb-6">
            {pendingProviders.map((prov) => (
              <div
                key={prov.id}
                className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                      {prov.category} • {prov.city}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                      Pending Verification
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-800">
                    {prov.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    {prov.description}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">
                    Contact: {prov.contactPerson} • {prov.phone} • {prov.email}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleProviderDecision(prov.id, 'verify')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4F6F5B] py-2 text-xs font-semibold text-white hover:bg-[#3D5746] transition cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve &amp; Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => handleProviderDecision(prov.id, 'reject')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          Provider Directory ({reviewedProviders.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4DED3] text-slate-500">
                <th className="py-2 pr-4 font-semibold">Provider</th>
                <th className="py-2 pr-4 font-semibold">Category</th>
                <th className="py-2 pr-4 font-semibold">City</th>
                <th className="py-2 pr-4 font-semibold">Packages</th>
                <th className="py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE3]">
              {reviewedProviders.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-4 font-medium text-slate-800">
                    {p.name}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600">{p.category}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{p.city}</td>
                  <td className="py-2.5 pr-4 text-slate-600">
                    {p.services.length} listed
                  </td>
                  <td className="py-2.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        p.verified
                          ? 'bg-[#E9EFEA] text-[#3D5746]'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Ritual Categories & Compliance Logs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Ritual Categories */}
        <section className="rounded-2xl border border-[#E4DED3] bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 text-slate-800">
            <Sparkles className="h-4 w-4 text-[#4F6F5B]" />
            <h2 className="font-serif-display text-xl font-semibold">
              Ritual Categories
            </h2>
          </div>

          <div className="space-y-2.5">
            {data.rituals.map((rit) => (
              <div
                key={rit.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#E4DED3] bg-[#FAF8F4] p-3.5"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-800">
                    {rit.name}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {rit.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleRitual(rit.id)}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer transition ${
                    rit.active
                      ? 'bg-[#E9EFEA] text-[#3D5746]'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {rit.active ? 'Active' : 'Inactive'}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddRitual}
            className="rounded-xl border border-[#C5D6CA] bg-[#F6F9F7] p-4 space-y-2.5"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#3D5746]">
              <Plus className="h-3.5 w-3.5" />
              Add New Ritual Category
            </div>
            <input
              type="text"
              required
              value={ritualName}
              onChange={(e) => setRitualName(e.target.value)}
              placeholder="Category name (e.g., Buddhist, Jain, Parsi)"
              className="w-full rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-xs focus:border-[#4F6F5B] focus:outline-none"
            />
            <input
              type="text"
              value={ritualDesc}
              onChange={(e) => setRitualDesc(e.target.value)}
              placeholder="Brief ceremonial description"
              className="w-full rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-xs focus:border-[#4F6F5B] focus:outline-none"
            />
            <input
              type="text"
              value={ritualCustoms}
              onChange={(e) => setRitualCustoms(e.target.value)}
              placeholder="Default customs guidance"
              className="w-full rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-xs focus:border-[#4F6F5B] focus:outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#4F6F5B] py-2 text-xs font-semibold text-white hover:bg-[#3D5746] transition cursor-pointer"
            >
              Add Ritual Category
            </button>
          </form>
        </section>

        {/* Compliance & Escalation Logs */}
        <section className="rounded-2xl border border-[#E4DED3] bg-white p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-slate-800">
              <ScrollText className="h-4 w-4 text-[#4F6F5B]" />
              <h2 className="font-serif-display text-xl font-semibold">
                Compliance &amp; Escalation Logs
              </h2>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-[#F3EFE6] p-1 border border-[#E4DED3]">
              {(['All', 'Open', 'Escalation', 'Warning'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setLogFilter(f)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    logFilter === f
                      ? 'bg-white text-[#3D5746] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className={`rounded-xl border p-3.5 ${
                  log.resolved
                    ? 'border-[#E4DED3] bg-[#FAF8F4]/70'
                    : log.severity === 'Escalation'
                      ? 'border-rose-200 bg-rose-50/50'
                      : 'border-amber-200 bg-amber-50/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        log.severity === 'Escalation'
                          ? 'bg-rose-100 text-rose-700'
                          : log.severity === 'Warning'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-[#E9EFEA] text-[#3D5746]'
                      }`}
                    >
                      {log.severity}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {log.category} • {formatDate(log.timestamp)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleResolveLog(log.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition ${
                      log.resolved
                        ? 'bg-white border border-[#E4DED3] text-slate-600'
                        : 'bg-[#4F6F5B] text-white hover:bg-[#3D5746]'
                    }`}
                  >
                    {log.resolved ? 'Resolved ✓' : 'Mark Resolved'}
                  </button>
                </div>
                <p className="text-xs text-slate-800 leading-relaxed">
                  {log.message}
                </p>
                <div className="text-[11px] text-slate-500 mt-1">
                  Actor: {log.actor}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddLog}
            className="rounded-xl border border-[#E4DED3] bg-[#FAF8F4] p-4 space-y-2.5"
          >
            <div className="text-xs font-semibold text-slate-700">
              Record New Compliance / Escalation Note
            </div>
            <div className="flex gap-2">
              <select
                value={logSeverity}
                onChange={(e) =>
                  setLogSeverity(e.target.value as ComplianceLog['severity'])
                }
                className="rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-xs focus:border-[#4F6F5B] focus:outline-none"
              >
                <option value="Escalation">Escalation</option>
                <option value="Warning">Warning</option>
                <option value="Info">Info</option>
              </select>
              <input
                type="text"
                required
                value={logMessage}
                onChange={(e) => setLogMessage(e.target.value)}
                placeholder="Describe compliance issue or audit observation..."
                className="flex-1 rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-xs focus:border-[#4F6F5B] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#4F6F5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3D5746] transition cursor-pointer"
              >
                Log
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
