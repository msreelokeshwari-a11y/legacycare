'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Save,
  CheckCircle2,
  Trash2,
  FileText,
  Calculator,
  UserCheck,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  MapPin,
  Heart,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { formatCurrency, formatDate, generateAccessCode } from '@/lib/format';
import {
  FuneralPlan,
  ProviderCategory,
  RitualCategory,
  ServiceProvider,
  SupportingDocument,
} from '@/lib/types';

function createEmptyPlan(
  plannerUserId: string,
  withFreshCode = false
): FuneralPlan {
  return {
    id: '',
    plannerUserId,
    status: 'Draft',
    fullName: '',
    dateOfBirth: '',
    city: 'Bengaluru',
    preferredLocation: '',
    dispositionPreference: 'Cremation',
    emergencyContact: '',
    ritualType: 'Hindu',
    clergyPreference: '',
    clergyContact: '',
    musicPreferences: '',
    prayersAndReadings: '',
    customsAndInstructions: '',
    dressCodeOrTheme: '',
    selectedProviders: {},
    estimatedBudget: 5000,
    contingencyAllowance: 5000,
    documents: [],
    personalNotes: '',
    nominee: {
      name: '',
      relation: '',
      phone: '',
      email: '',
      accessCode: withFreshCode ? generateAccessCode() : '',
    },
    checklistProgress: {},
    createdAt: '',
    updatedAt: '',
  };
}

export default function PlannerDashboard() {
  const { user } = useAuth();
  const [plans, setPlans] = useState<FuneralPlan[]>([]);
  const [providers, setProviders] = useState<ServiceProvider[]>([]);
  const [rituals, setRituals] = useState<RitualCategory[]>([]);
  const [form, setForm] = useState<FuneralPlan>(() =>
    createEmptyPlan('user-planner-1')
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);

  // New Document mini-form state
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] =
    useState<SupportingDocument['type']>('Will / Legal');
  const [docRef, setDocRef] = useState('');
  const [docNotes, setDocNotes] = useState('');

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetch('/api/plans', { cache: 'no-store' }),
      fetch('/api/providers?verifiedOnly=true', { cache: 'no-store' }),
      fetch('/api/rituals?activeOnly=true', { cache: 'no-store' }),
    ])
      .then(async ([plansRes, provRes, ritRes]) => {
        const plansData = (await plansRes.json()) as { plans: FuneralPlan[] };
        const provData = (await provRes.json()) as {
          providers: ServiceProvider[];
        };
        const ritData = (await ritRes.json()) as { rituals: RitualCategory[] };
        if (!active) return;
        setPlans(plansData.plans);
        setProviders(provData.providers);
        setRituals(ritData.rituals);

        if (plansData.plans.length > 0) {
          const preferred =
            (user?.id &&
              plansData.plans.find((p) => p.plannerUserId === user.id)) ||
            plansData.plans[0];
          setForm(preferred);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const providersByCategory = useMemo(() => {
    const map: Record<ProviderCategory, ServiceProvider[]> = {
      'Funeral Agency': [],
      Transportation: [],
      'Flowers & Decor': [],
    };
    for (const p of providers) {
      map[p.category]?.push(p);
    }
    return map;
  }, [providers]);

  const budgetBreakdown = useMemo(() => {
    const items: Array<{ label: string; provider: string; price: number }> = [];
    const lookup = (
      label: string,
      provId?: string,
      srvId?: string
    ) => {
      if (!provId || !srvId) return;
      const p = providers.find((x) => x.id === provId);
      const s = p?.services.find((x) => x.id === srvId);
      if (p && s) {
        items.push({ label: `${label}: ${s.name}`, provider: p.name, price: s.price });
      }
    };
    lookup(
      'Agency',
      form.selectedProviders.agencyId,
      form.selectedProviders.agencyServiceId
    );
    lookup(
      'Transport',
      form.selectedProviders.transportId,
      form.selectedProviders.transportServiceId
    );
    lookup(
      'Flowers & Decor',
      form.selectedProviders.decorId,
      form.selectedProviders.decorServiceId
    );
    const servicesSubtotal = items.reduce((acc, i) => acc + i.price, 0);
    const contingency = Math.max(0, Number(form.contingencyAllowance) || 0);
    return {
      items,
      servicesSubtotal,
      contingency,
      grandTotal: servicesSubtotal + contingency,
    };
  }, [form.selectedProviders, form.contingencyAllowance, providers]);

  const handleSelectProvider = (
    slot: 'agency' | 'transport' | 'decor',
    providerId: string
  ) => {
    const provider = providers.find((p) => p.id === providerId);
    const firstAvailable =
      provider?.services.find((s) => s.available) ?? provider?.services[0];

    setForm((prev) => {
      const next = { ...prev.selectedProviders };
      if (slot === 'agency') {
        next.agencyId = providerId || undefined;
        next.agencyServiceId = firstAvailable?.id;
      } else if (slot === 'transport') {
        next.transportId = providerId || undefined;
        next.transportServiceId = firstAvailable?.id;
      } else {
        next.decorId = providerId || undefined;
        next.decorServiceId = firstAvailable?.id;
      }
      return { ...prev, selectedProviders: next };
    });
  };

  const handleSelectService = (
    slot: 'agency' | 'transport' | 'decor',
    serviceId: string
  ) => {
    setForm((prev) => {
      const next = { ...prev.selectedProviders };
      if (slot === 'agency') next.agencyServiceId = serviceId;
      if (slot === 'transport') next.transportServiceId = serviceId;
      if (slot === 'decor') next.decorServiceId = serviceId;
      return { ...prev, selectedProviders: next };
    });
  };

  const handleApplyRitualDefaults = () => {
    const ritual = rituals.find((r) => r.name === form.ritualType);
    if (!ritual) return;
    setForm((prev) => ({
      ...prev,
      customsAndInstructions:
        prev.customsAndInstructions || ritual.defaultCustoms,
    }));
    showToast(`Applied traditional guidance for ${ritual.name}.`);
  };

  const handleAddDocument = () => {
    if (!docTitle.trim()) return;
    const newDoc: SupportingDocument = {
      id: `doc-${Date.now()}`,
      title: docTitle.trim(),
      type: docType,
      urlOrRef: docRef.trim() || 'Family Records Folder',
      notes: docNotes.trim(),
      addedAt: new Date().toISOString(),
    };
    setForm((prev) => ({
      ...prev,
      documents: [...prev.documents, newDoc],
    }));
    setDocTitle('');
    setDocRef('');
    setDocNotes('');
  };

  const handleSavePlan = async (
    targetStatus: 'Draft' | 'Finalized',
    syncRequests: boolean
  ) => {
    if (!form.fullName.trim()) {
      showToast('Please enter the plan holder’s full name first.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        plannerUserId: form.plannerUserId || user?.id || 'user-planner-1',
        plannerEmail: user?.email,
        status: targetStatus,
        syncServiceRequests: syncRequests,
      };
      const res = await fetch('/api/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { plan?: FuneralPlan; error?: string };
      if (!res.ok || !data.plan) {
        showToast(data.error || 'Could not save plan.');
        return;
      }
      setForm(data.plan);
      setPlans((prev) => {
        const exists = prev.some((p) => p.id === data.plan!.id);
        if (exists) {
          return prev.map((p) => (p.id === data.plan!.id ? data.plan! : p));
        }
        return [data.plan!, ...prev];
      });
      showToast(
        syncRequests
          ? `Plan finalized (${data.plan.nominee.accessCode}) & service requests sent to selected providers.`
          : 'Plan saved safely.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePlan = async (id: string) => {
    if (!id) return;
    const res = await fetch(`/api/plans/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const remaining = plans.filter((p) => p.id !== id);
      setPlans(remaining);
      setForm(remaining[0] ?? createEmptyPlan(user?.id || 'user-planner-1'));
      showToast('Plan removed.');
    }
  };

  const copyAccessCode = () => {
    if (!form.nominee.accessCode) return;
    void navigator.clipboard.writeText(form.nominee.accessCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-14 text-center text-sm text-slate-500">
        Loading your advance planning workspace...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#4F6F5B]">
            Planner Workspace
          </span>
          <h1 className="font-serif-display text-3xl font-semibold text-slate-800 mt-0.5">
            Advance Funeral &amp; Memorial Plan
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Record personal wishes, choose verified care partners, and assign a
            family nominee with calm clarity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              setForm(createEmptyPlan(user?.id || 'user-planner-1', true))
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4DFD7] bg-white px-4 py-2 text-xs font-semibold text-[#3D5746] hover:bg-[#E9EFEA] transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Plan
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSavePlan('Draft', false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D1C5] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#4F6F5B] transition cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSavePlan('Finalized', true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F6F5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3D5746] shadow-xs transition cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Finalize & Notify Providers'}
          </button>
        </div>
      </div>

      {toast && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-[#B8CBBF] bg-[#E9EFEA] px-4 py-3 text-sm text-[#3D5746]">
          <span className="font-medium">{toast}</span>
        </div>
      )}

      {/* Existing Plans Selector Strip */}
      <div className="mb-7 rounded-2xl border border-[#E4DED3] bg-white p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Saved Plans ({plans.length})
          </h2>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {plans.map((p) => {
            const isSelected = p.id === form.id;
            return (
              <div
                key={p.id}
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 transition ${
                  isSelected
                    ? 'border-[#4F6F5B] bg-[#E9EFEA]/60'
                    : 'border-[#E4DED3] bg-[#FAF8F4] hover:border-[#C5D6CA]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setForm(p)}
                  className="text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800">
                      {p.fullName}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        p.status === 'Finalized'
                          ? 'bg-[#4F6F5B] text-white'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {p.ritualType} • {formatCurrency(p.estimatedBudget)} •
                    Updated {formatDate(p.updatedAt)}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePlan(p.id)}
                  title="Delete plan"
                  className="ml-1 rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Form Sections */}
        <div className="space-y-6 lg:col-span-2">
          {/* Section 1: Personal & Location Details */}
          <section className="rounded-2xl border border-[#E4DED3] bg-white p-6 shadow-2xs">
            <div className="flex items-center gap-2 text-slate-800 mb-4">
              <MapPin className="h-4 w-4 text-[#4F6F5B]" />
              <h2 className="font-serif-display text-lg font-semibold">
                1. Personal Details &amp; Preferred Location
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Full Name of Plan Holder *
                </label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) =>
                    setForm({ ...form, fullName: e.target.value })
                  }
                  placeholder="e.g., Ananya Sharma"
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) =>
                    setForm({ ...form, dateOfBirth: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  City / Region
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="e.g., Bengaluru"
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Disposition Preference
                </label>
                <select
                  value={form.dispositionPreference}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      dispositionPreference: e.target
                        .value as FuneralPlan['dispositionPreference'],
                    })
                  }
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                >
                  <option value="Cremation">Cremation</option>
                  <option value="Burial">Traditional Burial</option>
                  <option value="Eco-Burial">Eco-Burial / Green Memorial</option>
                  <option value="Memorial Only">Memorial Gathering Only</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Preferred Funeral / Ceremony Location
                </label>
                <input
                  type="text"
                  value={form.preferredLocation}
                  onChange={(e) =>
                    setForm({ ...form, preferredLocation: e.target.value })
                  }
                  placeholder="Crematorium, parish, gurdwara, cemetery, or family prayer hall"
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Primary Emergency Family Contact
                </label>
                <input
                  type="text"
                  value={form.emergencyContact}
                  onChange={(e) =>
                    setForm({ ...form, emergencyContact: e.target.value })
                  }
                  placeholder="Name, relationship, and phone number"
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Ritual & Ceremony Wishes */}
          <section className="rounded-2xl border border-[#E4DED3] bg-white p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 text-slate-800">
                <Heart className="h-4 w-4 text-[#4F6F5B]" />
                <h2 className="font-serif-display text-lg font-semibold">
                  2. Ritual Type &amp; Ceremony Preferences
                </h2>
              </div>
              <button
                type="button"
                onClick={handleApplyRitualDefaults}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFD7] bg-[#F6F9F7] px-2.5 py-1 text-[11px] font-medium text-[#3D5746] hover:bg-[#E9EFEA] transition cursor-pointer"
              >
                <Sparkles className="h-3 w-3" />
                Load Traditional Defaults
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ritual / Tradition Category
                </label>
                <select
                  value={form.ritualType}
                  onChange={(e) =>
                    setForm({ ...form, ritualType: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                >
                  {rituals.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Dress Code / Atmosphere Theme
                </label>
                <input
                  type="text"
                  value={form.dressCodeOrTheme}
                  onChange={(e) =>
                    setForm({ ...form, dressCodeOrTheme: e.target.value })
                  }
                  placeholder="e.g., Soft white or ivory attire"
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Priest / Pandit / Clergy / Celebrant Preference
                </label>
                <input
                  type="text"
                  value={form.clergyPreference}
                  onChange={(e) =>
                    setForm({ ...form, clergyPreference: e.target.value })
                  }
                  placeholder="Preferred officiant name or language"
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Officiant Phone / Parish Contact
                </label>
                <input
                  type="text"
                  value={form.clergyContact}
                  onChange={(e) =>
                    setForm({ ...form, clergyContact: e.target.value })
                  }
                  placeholder="+91 98..."
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Music, Hymns, Bhajans, or Kirtan
                </label>
                <textarea
                  rows={2}
                  value={form.musicPreferences}
                  onChange={(e) =>
                    setForm({ ...form, musicPreferences: e.target.value })
                  }
                  placeholder="Specify preferred instrumental pieces, hymns, chants, or playlists"
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Prayers, Scriptures &amp; Readings
                </label>
                <textarea
                  rows={2}
                  value={form.prayersAndReadings}
                  onChange={(e) =>
                    setForm({ ...form, prayersAndReadings: e.target.value })
                  }
                  placeholder="Verses, poems, or specific blessings to be read"
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Customs &amp; Special Ceremony Instructions
                </label>
                <textarea
                  rows={3}
                  value={form.customsAndInstructions}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      customsAndInstructions: e.target.value,
                    })
                  }
                  placeholder="Any cultural customs, charity wishes in lieu of flowers, or post-ceremony gathering instructions"
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Section 3: Select Verified Service Providers */}
          <section className="rounded-2xl border border-[#E4DED3] bg-white p-6 shadow-2xs">
            <h2 className="font-serif-display text-lg font-semibold text-slate-800 mb-1">
              3. Select Verified Service Providers
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Only admin-verified partners appear here with transparent package
              pricing.
            </p>

            <div className="space-y-5">
              {(
                [
                  {
                    slot: 'agency' as const,
                    category: 'Funeral Agency' as ProviderCategory,
                    selectedProvId: form.selectedProviders.agencyId,
                    selectedSrvId: form.selectedProviders.agencyServiceId,
                  },
                  {
                    slot: 'transport' as const,
                    category: 'Transportation' as ProviderCategory,
                    selectedProvId: form.selectedProviders.transportId,
                    selectedSrvId: form.selectedProviders.transportServiceId,
                  },
                  {
                    slot: 'decor' as const,
                    category: 'Flowers & Decor' as ProviderCategory,
                    selectedProvId: form.selectedProviders.decorId,
                    selectedSrvId: form.selectedProviders.decorServiceId,
                  },
                ] as const
              ).map((group) => {
                const list = providersByCategory[group.category];
                const activeProv = list.find(
                  (p) => p.id === group.selectedProvId
                );

                return (
                  <div
                    key={group.category}
                    className="rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/70 p-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <label className="text-xs font-semibold uppercase tracking-wider text-[#3D5746]">
                        {group.category}
                      </label>
                      <select
                        value={group.selectedProvId || ''}
                        onChange={(e) =>
                          handleSelectProvider(group.slot, e.target.value)
                        }
                        className="rounded-xl border border-[#D8D1C5] bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-[#4F6F5B] focus:outline-none"
                      >
                        <option value="">— None selected —</option>
                        {list.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.city}) ★ {p.rating}
                          </option>
                        ))}
                      </select>
                    </div>

                    {activeProv && (
                      <div className="space-y-2 mt-2">
                        <p className="text-xs text-slate-600">
                          {activeProv.description}
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {activeProv.services.map((srv) => {
                            const checked = group.selectedSrvId === srv.id;
                            return (
                              <button
                                key={srv.id}
                                type="button"
                                disabled={!srv.available}
                                onClick={() =>
                                  handleSelectService(group.slot, srv.id)
                                }
                                className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                                  checked
                                    ? 'border-[#4F6F5B] bg-[#E9EFEA]/70'
                                    : 'border-[#E4DED3] bg-white hover:border-[#B8CBBF]'
                                } ${!srv.available ? 'opacity-50 cursor-not-allowed' : ''}`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-xs font-semibold text-slate-800">
                                    {srv.name}
                                  </span>
                                  <span className="text-xs font-bold text-[#3D5746] shrink-0">
                                    {formatCurrency(srv.price)}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                                  {srv.description}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 4: Supporting Documents & Personal Notes */}
          <section className="rounded-2xl border border-[#E4DED3] bg-white p-6 shadow-2xs">
            <div className="flex items-center gap-2 text-slate-800 mb-4">
              <FileText className="h-4 w-4 text-[#4F6F5B]" />
              <h2 className="font-serif-display text-lg font-semibold">
                4. Supporting Documents &amp; Personal Notes
              </h2>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-[#E4DED3] bg-[#FAF8F4] p-4">
                <div className="text-xs font-semibold text-slate-700 mb-2.5">
                  Add Document Reference or Link
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Document title (e.g. Last Will)"
                    className="rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-xs focus:border-[#4F6F5B] focus:outline-none"
                  />
                  <select
                    value={docType}
                    onChange={(e) =>
                      setDocType(e.target.value as SupportingDocument['type'])
                    }
                    className="rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-xs focus:border-[#4F6F5B] focus:outline-none"
                  >
                    <option value="Will / Legal">Will / Legal</option>
                    <option value="Medical Directive">Medical Directive</option>
                    <option value="Insurance">Insurance</option>
                    <option value="Identity">Identity</option>
                    <option value="Personal Letter">Personal Letter</option>
                    <option value="Other">Other</option>
                  </select>
                  <input
                    type="text"
                    value={docRef}
                    onChange={(e) => setDocRef(e.target.value)}
                    placeholder="Locker #, link, or lawyer contact"
                    className="rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-xs focus:border-[#4F6F5B] focus:outline-none"
                  />
                </div>
                <div className="mt-2.5 flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={docNotes}
                    onChange={(e) => setDocNotes(e.target.value)}
                    placeholder="Helpful retrieval note for your nominee"
                    className="flex-1 rounded-xl border border-[#E4DED3] bg-white px-3 py-2 text-xs focus:border-[#4F6F5B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddDocument}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#4F6F5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3D5746] transition cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Document
                  </button>
                </div>
              </div>

              {form.documents.length > 0 && (
                <div className="space-y-2">
                  {form.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#E4DED3] bg-white px-4 py-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-800">
                            {doc.title}
                          </span>
                          <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-medium text-[#3D5746]">
                            {doc.type}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          Location / Ref: {doc.urlOrRef}
                        </div>
                        {doc.notes && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {doc.notes}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            documents: prev.documents.filter(
                              (d) => d.id !== doc.id
                            ),
                          }))
                        }
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Personal Notes &amp; Message to Family
                </label>
                <textarea
                  rows={3}
                  value={form.personalNotes}
                  onChange={(e) =>
                    setForm({ ...form, personalNotes: e.target.value })
                  }
                  placeholder="Write a warm personal note, remembrance wish, or guidance for your family..."
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3.5 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Budget Calculator & Nominee Assignment */}
        <div className="space-y-6">
          {/* Estimated Budget Calculator */}
          <aside className="rounded-2xl border border-[#C5D6CA] bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 text-[#3D5746] mb-4">
              <Calculator className="h-4 w-4" />
              <h2 className="font-serif-display text-lg font-semibold">
                Estimated Budget Calculator
              </h2>
            </div>

            <div className="space-y-2.5 text-xs border-b border-[#E4DED3] pb-4">
              {budgetBreakdown.items.length === 0 ? (
                <p className="text-slate-500 italic">
                  Select service packages on the left to compute an itemized
                  estimate.
                </p>
              ) : (
                budgetBreakdown.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="font-medium text-slate-800">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.provider}
                      </div>
                    </div>
                    <span className="font-semibold text-slate-800 shrink-0">
                      {formatCurrency(item.price)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Selected Services Subtotal</span>
                <span className="font-medium text-slate-800">
                  {formatCurrency(budgetBreakdown.servicesSubtotal)}
                </span>
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Venue / Officiant / Contingency Allowance (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={form.contingencyAllowance}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      contingencyAllowance: Math.max(
                        0,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4] px-3 py-2 text-sm font-medium text-slate-800 focus:border-[#4F6F5B] focus:outline-none"
                />
              </div>

              <div className="rounded-xl bg-[#E9EFEA] p-4 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#3D5746]">
                  Estimated Total
                </span>
                <span className="font-serif-display text-2xl font-bold text-[#3D5746]">
                  {formatCurrency(budgetBreakdown.grandTotal)}
                </span>
              </div>
            </div>
          </aside>

          {/* Assign Nominee / Family Contact */}
          <aside className="rounded-2xl border border-[#E4DED3] bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 text-slate-800 mb-4">
              <UserCheck className="h-4 w-4 text-[#4F6F5B]" />
              <h2 className="font-serif-display text-lg font-semibold">
                5. Assign Family Nominee
              </h2>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nominee Full Name
                </label>
                <input
                  type="text"
                  value={form.nominee.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      nominee: { ...form.nominee, name: e.target.value },
                    })
                  }
                  placeholder="e.g., Rohan Sharma"
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Relation
                  </label>
                  <input
                    type="text"
                    value={form.nominee.relation}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        nominee: { ...form.nominee, relation: e.target.value },
                      })
                    }
                    placeholder="Son / Spouse"
                    className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={form.nominee.phone}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        nominee: { ...form.nominee, phone: e.target.value },
                      })
                    }
                    placeholder="+91 98..."
                    className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nominee Email
                </label>
                <input
                  type="email"
                  value={form.nominee.email}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      nominee: { ...form.nominee, email: e.target.value },
                    })
                  }
                  placeholder="nominee@family.demo"
                  className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4]/60 px-3 py-2 text-sm focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Private Nominee Access Code
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={form.nominee.accessCode}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        nominee: {
                          ...form.nominee,
                          accessCode: e.target.value.toUpperCase(),
                        },
                      })
                    }
                    className="flex-1 rounded-xl border border-[#C5D6CA] bg-[#F6F9F7] px-3 py-2 font-mono text-sm font-bold tracking-wider text-[#3D5746] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        nominee: {
                          ...form.nominee,
                          accessCode: generateAccessCode(),
                        },
                      })
                    }
                    title="Generate new access code"
                    className="rounded-xl border border-[#E4DED3] bg-white p-2 text-slate-600 hover:border-[#4F6F5B] cursor-pointer"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={copyAccessCode}
                    title="Copy access code"
                    className="rounded-xl border border-[#E4DED3] bg-white p-2 text-slate-600 hover:border-[#4F6F5B] cursor-pointer"
                  >
                    {copiedCode ? (
                      <Check className="h-4 w-4 text-[#4F6F5B]" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {form.nominee.accessCode && (
                <Link
                  href={`/nominee?code=${encodeURIComponent(form.nominee.accessCode)}`}
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#D4DFD7] bg-[#FAF8F4] px-3 py-2 text-xs font-semibold text-[#3D5746] hover:bg-[#E9EFEA] transition"
                >
                  Preview Nominee View
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
