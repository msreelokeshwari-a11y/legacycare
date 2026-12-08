'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  KeyRound,
  Printer,
  Download,
  Phone,
  Mail,
  MapPin,
  CheckSquare,
  Square,
  FileText,
  Sparkles,
  Clock,
  Heart,
  AlertCircle,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';
import {
  FuneralPlan,
  RitualCategory,
  ServiceItem,
  ServiceProvider,
  ServiceRequestStatus,
} from '@/lib/types';

interface DemoNomineeSummary {
  planId: string;
  planHolderName: string;
  ritualType: string;
  status: string;
  nomineeName: string;
  nomineeEmail: string;
  accessCode: string;
}

interface AllocationDetail {
  roleLabel: string;
  provider: ServiceProvider;
  service: ServiceItem | null;
  requestStatus: ServiceRequestStatus | 'Not Requested';
}

function NomineeContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get('code') || '';

  const [email, setEmail] = useState('');
  const [accessCode, setAccessCode] = useState(initialCode);
  const [demoNominees, setDemoNominees] = useState<DemoNomineeSummary[]>([]);
  const [plan, setPlan] = useState<FuneralPlan | null>(null);
  const [allocations, setAllocations] = useState<AllocationDetail[]>([]);
  const [ritual, setRitual] = useState<RitualCategory | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const performLookup = useCallback(
    async (lookupEmail: string, lookupCode: string) => {
      setError('');
      setLoading(true);
      try {
        const res = await fetch('/api/nominee/lookup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: lookupEmail,
            accessCode: lookupCode,
          }),
        });
        const data = (await res.json()) as {
          plan?: FuneralPlan;
          allocations?: AllocationDetail[];
          ritual?: RitualCategory | null;
          error?: string;
        };
        if (!res.ok || !data.plan) {
          setError(data.error || 'Could not locate matching plan.');
          return;
        }
        setPlan(data.plan);
        setAllocations(data.allocations ?? []);
        setRitual(data.ritual ?? null);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void (async () => {
      const res = await fetch('/api/nominee/lookup', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          demoNominees: DemoNomineeSummary[];
        };
        setDemoNominees(data.demoNominees);
        if (initialCode) {
          void performLookup('', initialCode);
        } else if (data.demoNominees.length > 0) {
          // Pre-load the first demo nominee for effortless instant preview
          const first = data.demoNominees[0];
          setAccessCode(first.accessCode);
          setEmail(first.nomineeEmail);
          void performLookup(first.nomineeEmail, first.accessCode);
        }
      }
    })();
  }, [initialCode, performLookup]);

  const checklistItems = React.useMemo(() => {
    if (!plan) return [];
    const fromPlan = Object.keys(plan.checklistProgress || {});
    if (fromPlan.length > 0) return fromPlan;
    return ritual?.defaultChecklist ?? [];
  }, [plan, ritual]);

  const completedCount = checklistItems.filter(
    (item) => plan?.checklistProgress?.[item]
  ).length;

  const toggleChecklistItem = async (stepLabel: string) => {
    if (!plan) return;
    const nextProgress = {
      ...plan.checklistProgress,
      [stepLabel]: !plan.checklistProgress?.[stepLabel],
    };
    setPlan({ ...plan, checklistProgress: nextProgress });

    await fetch(`/api/plans/${plan.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checklistProgress: nextProgress }),
    });
  };

  const handleDownloadSummary = () => {
    if (!plan) return;
    const lines = [
      'LEGACYCARE — ADVANCE FUNERAL & MEMORIAL SUMMARY',
      '================================================',
      `Plan Holder: ${plan.fullName}`,
      `Status: ${plan.status}`,
      `City: ${plan.city}`,
      `Disposition Preference: ${plan.dispositionPreference}`,
      `Preferred Location: ${plan.preferredLocation}`,
      `Ritual / Tradition: ${plan.ritualType}`,
      `Clergy / Officiant: ${plan.clergyPreference} (${plan.clergyContact || 'N/A'})`,
      `Dress Code / Theme: ${plan.dressCodeOrTheme || 'N/A'}`,
      '',
      'MUSIC & PRAYERS',
      `Music: ${plan.musicPreferences || 'N/A'}`,
      `Prayers & Readings: ${plan.prayersAndReadings || 'N/A'}`,
      `Customs & Instructions: ${plan.customsAndInstructions || 'N/A'}`,
      '',
      'PERSONAL MESSAGE TO FAMILY',
      plan.personalNotes || 'N/A',
      '',
      'SELECTED SERVICE PROVIDERS',
      ...allocations.map(
        (a) =>
          `- [${a.roleLabel}] ${a.provider.name} | ${a.service?.name ?? 'Standard'} (${formatCurrency(a.service?.price ?? 0)}) | Contact: ${a.provider.contactPerson} ${a.provider.phone} / ${a.provider.email}`
      ),
      `Estimated Total Budget: ${formatCurrency(plan.estimatedBudget)}`,
      '',
      'SUPPORTING DOCUMENTS',
      ...(plan.documents.length > 0
        ? plan.documents.map(
            (d) => `- ${d.title} (${d.type}): ${d.urlOrRef} — ${d.notes}`
          )
        : ['- None listed']),
      '',
      'EXECUTION CHECKLIST',
      ...checklistItems.map(
        (step) => `[${plan.checklistProgress?.[step] ? 'x' : ' '}] ${step}`
      ),
    ];

    const blob = new Blob([lines.join('\n')], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LegacyCare-${plan.fullName.replace(/\s+/g, '-')}-Summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Access Gate / Lookup Header */}
      <div className="rounded-2xl border border-[#E4DED3] bg-white p-6 shadow-2xs mb-8 no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4F6F5B]">
              Nominee &amp; Family Portal
            </span>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-slate-800 mt-0.5">
              Access Finalized Funeral Wishes
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Enter your nominee email and/or private access code, or choose a
              demo nominee below.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void performLookup(email, accessCode);
          }}
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Nominee email (optional if code given)"
            className="rounded-xl border border-[#E4DED3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
          />
          <div className="relative">
            <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
              placeholder="Access Code (e.g., LC-4829)"
              className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4] pl-9 pr-3.5 py-2.5 font-mono text-sm font-semibold tracking-wider focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[#4F6F5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3D5746] transition cursor-pointer"
          >
            {loading ? 'Unlocking...' : 'Unlock Family Plan'}
          </button>
        </form>

        {/* Quick Demo Nominees */}
        {demoNominees.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[#E4DED3] flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
              <Sparkles className="h-3.5 w-3.5 text-[#4F6F5B]" />
              Quick Demo Access:
            </span>
            {demoNominees.map((d) => (
              <button
                key={d.planId}
                type="button"
                onClick={() => {
                  setEmail(d.nomineeEmail);
                  setAccessCode(d.accessCode);
                  void performLookup(d.nomineeEmail, d.accessCode);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  plan?.id === d.planId
                    ? 'border-[#4F6F5B] bg-[#E9EFEA] text-[#3D5746]'
                    : 'border-[#E4DED3] bg-[#FAF8F4] text-slate-700 hover:border-[#4F6F5B]'
                }`}
              >
                {d.nomineeName || 'Nominee'} ({d.planHolderName.split(' ')[0]}) •{' '}
                <span className="font-mono font-bold">{d.accessCode}</span>
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
      </div>

      {/* Unlocked Plan Display */}
      {plan && (
        <div className="space-y-6">
          {/* Summary Banner */}
          <div className="print-container rounded-2xl border border-[#C5D6CA] bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E4DED3] pb-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="rounded-full bg-[#E9EFEA] px-3 py-0.5 text-xs font-semibold text-[#3D5746]">
                    {plan.ritualType} Rites
                  </span>
                  <span className="rounded-full bg-stone-100 px-3 py-0.5 text-xs font-medium text-slate-700">
                    {plan.dispositionPreference}
                  </span>
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                      plan.status === 'Finalized'
                        ? 'bg-[#4F6F5B] text-white'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {plan.status}
                  </span>
                </div>
                <h2 className="font-serif-display text-3xl font-semibold text-slate-800">
                  In Loving Preparation: {plan.fullName}
                </h2>
                <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#4F6F5B]" />
                    {plan.preferredLocation || plan.city}
                  </span>
                  <span>•</span>
                  <span>Last updated {formatDate(plan.updatedAt)}</span>
                  <span>•</span>
                  <span>
                    Nominee: <strong>{plan.nominee.name}</strong> (
                    {plan.nominee.relation})
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2 no-print shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4DFD7] bg-[#F6F9F7] px-4 py-2 text-xs font-semibold text-[#3D5746] hover:bg-[#E9EFEA] transition cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSummary}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F6F5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3D5746] transition cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Summary
                </button>
              </div>
            </div>

            {/* Wishes Grid */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 mt-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4F6F5B] mb-1">
                    Officiant &amp; Ceremony Atmosphere
                  </h3>
                  <p className="text-sm text-slate-800 font-medium">
                    {plan.clergyPreference || 'Family / Community Officiant'}
                  </p>
                  {plan.clergyContact && (
                    <p className="text-xs text-slate-600 mt-0.5">
                      Contact: {plan.clergyContact}
                    </p>
                  )}
                  {plan.dressCodeOrTheme && (
                    <p className="text-xs text-slate-600 mt-1">
                      <strong>Attire / Theme:</strong> {plan.dressCodeOrTheme}
                    </p>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4F6F5B] mb-1">
                    Music, Hymns &amp; Chants
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {plan.musicPreferences || 'No specific music recorded.'}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4F6F5B] mb-1">
                    Prayers &amp; Readings
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {plan.prayersAndReadings || 'Standard traditional prayers.'}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-xl border border-[#E4DED3] bg-[#FAF8F4] p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4F6F5B] mb-1.5">
                    Customs &amp; Special Instructions
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {plan.customsAndInstructions ||
                      'Please follow calm family traditions.'}
                  </p>
                </div>

                {plan.personalNotes && (
                  <div className="rounded-xl border border-[#D4DFD7] bg-[#F6F9F7] p-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#3D5746] mb-1.5">
                      <Heart className="h-3.5 w-3.5" />
                      Personal Note from {plan.fullName.split(' ')[0]}
                    </div>
                    <p className="text-sm italic text-slate-700 leading-relaxed">
                      &ldquo;{plan.personalNotes}&rdquo;
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between rounded-xl border border-[#E4DED3] bg-white px-4 py-3">
                  <span className="text-xs font-medium text-slate-600">
                    Estimated Ceremony Budget
                  </span>
                  <span className="font-serif-display text-xl font-bold text-[#3D5746]">
                    {formatCurrency(plan.estimatedBudget)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Direct Provider Contact Cards + Supporting Docs */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
              <h3 className="font-serif-display text-xl font-semibold text-slate-800">
                Direct Service Provider Contacts
              </h3>
              {allocations.length === 0 ? (
                <div className="rounded-2xl border border-[#E4DED3] bg-white p-6 text-sm text-slate-500">
                  No service providers have been assigned to this plan yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {allocations.map((alloc) => (
                    <div
                      key={alloc.provider.id}
                      className="rounded-2xl border border-[#E4DED3] bg-white p-5 shadow-2xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4F6F5B]">
                            {alloc.roleLabel}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              alloc.requestStatus === 'Confirmed' ||
                              alloc.requestStatus === 'Completed'
                                ? 'bg-[#E9EFEA] text-[#3D5746]'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {alloc.requestStatus}
                          </span>
                        </div>
                        <h4 className="text-base font-semibold text-slate-800">
                          {alloc.provider.name}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Point of Contact: {alloc.provider.contactPerson}
                        </p>
                        {alloc.service && (
                          <div className="mt-3 rounded-xl bg-[#FAF8F4] px-3 py-2 text-xs">
                            <div className="font-medium text-slate-800">
                              {alloc.service.name}
                            </div>
                            <div className="text-[#3D5746] font-semibold mt-0.5">
                              {formatCurrency(alloc.service.price)} (
                              {alloc.service.unit})
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#E4DED3] space-y-1.5 text-xs">
                        <a
                          href={`tel:${alloc.provider.phone}`}
                          className="flex items-center gap-2 font-medium text-[#3D5746] hover:underline"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {alloc.provider.phone}
                        </a>
                        <a
                          href={`mailto:${alloc.provider.email}`}
                          className="flex items-center gap-2 text-slate-600 hover:underline"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          {alloc.provider.email}
                        </a>
                        <div className="flex items-start gap-2 text-slate-500">
                          <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          <span>{alloc.provider.address}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Supporting Documents */}
              <div className="rounded-2xl border border-[#E4DED3] bg-white p-5">
                <div className="flex items-center gap-2 text-slate-800 mb-3">
                  <FileText className="h-4 w-4 text-[#4F6F5B]" />
                  <h3 className="font-serif-display text-lg font-semibold">
                    Supporting Documents &amp; Legal References
                  </h3>
                </div>
                {plan.documents.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No document references recorded.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {plan.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="rounded-xl border border-[#E4DED3] bg-[#FAF8F4] px-4 py-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-800">
                            {doc.title}
                          </span>
                          <span className="rounded-full bg-white border border-[#E4DED3] px-2 py-0.5 text-[10px] text-slate-600">
                            {doc.type}
                          </span>
                        </div>
                        <p className="text-xs text-[#3D5746] font-medium mt-1">
                          {doc.urlOrRef}
                        </p>
                        {doc.notes && (
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {doc.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Step-by-Step Execution Checklist */}
            <div className="rounded-2xl border border-[#C5D6CA] bg-white p-6 shadow-xs h-fit">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="font-serif-display text-lg font-semibold text-slate-800">
                  Execution Checklist
                </h3>
                <span className="text-xs font-semibold text-[#4F6F5B]">
                  {completedCount}/{checklistItems.length}
                </span>
              </div>
              <p className="text-xs text-slate-500 mb-4">
                Calm, step-by-step guidance tailored for {plan.ritualType}{' '}
                traditions. Progress saves automatically.
              </p>

              <div className="h-2 w-full rounded-full bg-[#E9EFEA] overflow-hidden mb-4">
                <div
                  className="h-full bg-[#4F6F5B] transition-all"
                  style={{
                    width: `${
                      checklistItems.length > 0
                        ? Math.round(
                            (completedCount / checklistItems.length) * 100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>

              <div className="space-y-2.5">
                {checklistItems.map((step) => {
                  const done = Boolean(plan.checklistProgress?.[step]);
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => toggleChecklistItem(step)}
                      className={`w-full flex items-start gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
                        done
                          ? 'border-[#C5D6CA] bg-[#F6F9F7] text-slate-500'
                          : 'border-[#E4DED3] bg-white text-slate-800 hover:border-[#4F6F5B]'
                      }`}
                    >
                      {done ? (
                        <CheckSquare className="h-4 w-4 text-[#4F6F5B] shrink-0 mt-0.5" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <span
                        className={`text-xs leading-relaxed ${
                          done ? 'line-through' : 'font-medium'
                        }`}
                      >
                        {step}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 rounded-xl bg-amber-50/80 border border-amber-200/80 p-3.5 flex items-start gap-2.5">
                <Clock className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-[11px] text-amber-900 leading-relaxed">
                  <strong>Gentle Reminder:</strong> Keep 3–4 copies of the
                  medical death certificate handy when coordinating municipal
                  permits and agency dispatch.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function NomineePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-14 text-center text-sm text-slate-500">
          Loading nominee portal...
        </div>
      }
    >
      <NomineeContent />
    </Suspense>
  );
}
