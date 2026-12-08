'use client';

import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Plus,
  ToggleLeft,
  ToggleRight,
  Trash2,
  MapPin,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { formatCurrency, formatDate } from '@/lib/format';
import {
  ServiceProvider,
  ServiceRequest,
  ServiceRequestStatus,
} from '@/lib/types';

export default function ProviderPortalPage() {
  const { user } = useAuth();
  const [providers, setProviders] = useState<ServiceProvider[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState<string>('prov-1');
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<
    'All' | ServiceRequestStatus
  >('All');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // New Service Listing Form
  const [srvName, setSrvName] = useState('');
  const [srvPrice, setSrvPrice] = useState('12000');
  const [srvUnit, setSrvUnit] = useState('per ceremony');
  const [srvDesc, setSrvDesc] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetch('/api/providers', { cache: 'no-store' }),
      fetch('/api/requests', { cache: 'no-store' }),
    ])
      .then(async ([provRes, reqRes]) => {
        const provData = (await provRes.json()) as {
          providers: ServiceProvider[];
        };
        const reqData = (await reqRes.json()) as { requests: ServiceRequest[] };
        if (!active) return;

        setProviders(provData.providers);
        setRequests(reqData.requests);

        if (
          user?.providerId &&
          provData.providers.some((p) => p.id === user.providerId)
        ) {
          setSelectedProviderId(user.providerId);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.providerId]);

  const activeProvider =
    providers.find((p) => p.id === selectedProviderId) ?? providers[0];

  const providerRequests = requests.filter(
    (r) =>
      r.providerId === activeProvider?.id &&
      (statusFilter === 'All' || r.status === statusFilter)
  );

  const handleUpdateRequestStatus = async (
    requestId: string,
    status: ServiceRequestStatus
  ) => {
    const res = await fetch('/api/requests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requestId,
        status,
        actor: activeProvider?.name,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { request: ServiceRequest };
      setRequests((prev) =>
        prev.map((r) => (r.id === requestId ? data.request : r))
      );
      showToast(`Request marked as ${status}.`);
    }
  };

  const handleToggleAvailability = async (serviceId: string) => {
    if (!activeProvider) return;
    const res = await fetch(`/api/providers/${activeProvider.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'toggle-service',
        serviceId,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { provider: ServiceProvider };
      setProviders((prev) =>
        prev.map((p) => (p.id === data.provider.id ? data.provider : p))
      );
      showToast('Updated service availability.');
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    if (!activeProvider) return;
    const res = await fetch(`/api/providers/${activeProvider.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'delete-service',
        serviceId,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { provider: ServiceProvider };
      setProviders((prev) =>
        prev.map((p) => (p.id === data.provider.id ? data.provider : p))
      );
      showToast('Service listing removed.');
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProvider || !srvName.trim()) return;
    const res = await fetch(`/api/providers/${activeProvider.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add-service',
        service: {
          name: srvName,
          price: Number(srvPrice) || 0,
          unit: srvUnit,
          description: srvDesc,
          available: true,
        },
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { provider: ServiceProvider };
      setProviders((prev) =>
        prev.map((p) => (p.id === data.provider.id ? data.provider : p))
      );
      setSrvName('');
      setSrvDesc('');
      showToast('Added transparent service listing.');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-14 text-center text-sm text-slate-500">
        Loading Service Provider Portal...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header & Provider Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#4F6F5B]">
            Service Provider Portal
          </span>
          <h1 className="font-serif-display text-3xl font-semibold text-slate-800 mt-0.5">
            {activeProvider?.name || 'Care Partner Workspace'}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-600">
            <span>{activeProvider?.category}</span>
            <span>•</span>
            <span>{activeProvider?.city}</span>
            <span>•</span>
            {activeProvider?.verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E9EFEA] px-2.5 py-0.5 font-semibold text-[#3D5746]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Partner
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800">
                <Clock className="h-3.5 w-3.5" />
                {activeProvider?.status}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#E4DED3] bg-white p-2.5">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Switch Demo Provider Account
          </label>
          <select
            value={activeProvider?.id || ''}
            onChange={(e) => setSelectedProviderId(e.target.value)}
            className="rounded-lg border border-[#E4DED3] bg-[#FAF8F4] px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-[#4F6F5B] focus:outline-none"
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.category})
              </option>
            ))}
          </select>
        </div>
      </div>

      {toast && (
        <div className="mb-6 rounded-xl border border-[#B8CBBF] bg-[#E9EFEA] px-4 py-3 text-sm font-medium text-[#3D5746]">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Incoming Service Requests */}
        <section className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[#4F6F5B]" />
              <h2 className="font-serif-display text-xl font-semibold text-slate-800">
                Incoming Service Requests
              </h2>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-[#F3EFE6] p-1 border border-[#E4DED3]">
              {(['All', 'Pending', 'Confirmed', 'Completed'] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded-lg px-3 py-1 text-xs font-medium transition cursor-pointer ${
                      statusFilter === tab
                        ? 'bg-white text-[#3D5746] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab}
                  </button>
                )
              )}
            </div>
          </div>

          {providerRequests.length === 0 ? (
            <div className="rounded-2xl border border-[#E4DED3] bg-white p-8 text-center text-sm text-slate-500">
              No {statusFilter === 'All' ? '' : statusFilter.toLowerCase()}{' '}
              requests for {activeProvider?.name} right now. Try selecting
              &ldquo;Shanti Memorial Services&rdquo; or &ldquo;Serene Journey
              Hearse&rdquo; above, or finalize a plan in the Planner Dashboard!
            </div>
          ) : (
            <div className="space-y-3">
              {providerRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl border border-[#E4DED3] bg-white p-5 shadow-2xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            req.status === 'Confirmed'
                              ? 'bg-[#E9EFEA] text-[#3D5746]'
                              : req.status === 'Completed'
                                ? 'bg-slate-800 text-white'
                                : req.status === 'Declined'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {req.status}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          {req.ritualType} Ceremony
                        </span>
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs text-slate-500">
                          {formatDate(req.createdAt)}
                        </span>
                      </div>

                      <h3 className="text-base font-semibold text-slate-800">
                        {req.serviceName} —{' '}
                        <span className="text-[#3D5746]">
                          {formatCurrency(req.quotedPrice)}
                        </span>
                      </h3>
                      <p className="text-xs text-slate-600 mt-1">
                        Plan Holder: <strong>{req.planHolderName}</strong> (
                        {req.plannerEmail})
                      </p>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#4F6F5B]" />
                        {req.preferredLocation}
                      </p>
                      {req.notes && (
                        <p className="mt-2 rounded-xl bg-[#FAF8F4] px-3 py-2 text-xs text-slate-600 border border-[#E4DED3]">
                          Note: {req.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex sm:flex-col gap-2 shrink-0">
                      {req.status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateRequestStatus(req.id, 'Confirmed')
                            }
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4F6F5B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3D5746] transition cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Accept &amp; Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateRequestStatus(req.id, 'Declined')
                            }
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Decline
                          </button>
                        </>
                      )}
                      {req.status === 'Confirmed' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateRequestStatus(req.id, 'Completed')
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700 transition cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Completed
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Transparent Service Listings & Availability */}
        <section className="space-y-4">
          <h2 className="font-serif-display text-xl font-semibold text-slate-800">
            Service Listings &amp; Pricing
          </h2>

          <div className="space-y-3">
            {activeProvider?.services.map((srv) => (
              <div
                key={srv.id}
                className="rounded-2xl border border-[#E4DED3] bg-white p-4 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                      {srv.name}
                    </h3>
                    <div className="text-sm font-bold text-[#3D5746] mt-0.5">
                      {formatCurrency(srv.price)}{' '}
                      <span className="text-[11px] font-normal text-slate-500">
                        / {srv.unit}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteService(srv.id)}
                    title="Delete listing"
                    className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {srv.description && (
                  <p className="text-xs text-slate-500 mt-1.5">
                    {srv.description}
                  </p>
                )}

                <div className="mt-3 pt-2.5 border-t border-[#E4DED3] flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-600">
                    Availability
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(srv.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      srv.available
                        ? 'bg-[#E9EFEA] text-[#3D5746]'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {srv.available ? (
                      <>
                        <ToggleRight className="h-4 w-4" />
                        Available
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="h-4 w-4" />
                        Paused
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add New Service Listing Form */}
          <form
            onSubmit={handleAddService}
            className="rounded-2xl border border-[#C5D6CA] bg-white p-5 space-y-3"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3D5746]">
              <Plus className="h-3.5 w-3.5" />
              Add Transparent Service Package
            </div>

            <input
              type="text"
              required
              value={srvName}
              onChange={(e) => setSrvName(e.target.value)}
              placeholder="Package name (e.g. Evening Prayer Setup)"
              className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4] px-3 py-2 text-xs focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                min={0}
                value={srvPrice}
                onChange={(e) => setSrvPrice(e.target.value)}
                placeholder="Price (₹)"
                className="rounded-xl border border-[#E4DED3] bg-[#FAF8F4] px-3 py-2 text-xs focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                value={srvUnit}
                onChange={(e) => setSrvUnit(e.target.value)}
                placeholder="Unit (flat package)"
                className="rounded-xl border border-[#E4DED3] bg-[#FAF8F4] px-3 py-2 text-xs focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
              />
            </div>

            <textarea
              rows={2}
              value={srvDesc}
              onChange={(e) => setSrvDesc(e.target.value)}
              placeholder="Clear description of what is included..."
              className="w-full rounded-xl border border-[#E4DED3] bg-[#FAF8F4] px-3 py-2 text-xs focus:border-[#4F6F5B] focus:bg-white focus:outline-none"
            />

            <button
              type="submit"
              className="w-full rounded-xl bg-[#4F6F5B] py-2 text-xs font-semibold text-white hover:bg-[#3D5746] transition cursor-pointer"
            >
              Publish Service Listing
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
