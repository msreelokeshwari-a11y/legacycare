import { NextRequest, NextResponse } from 'next/server';
import { generateAccessCode } from '@/lib/format';
import { generateId, mutateDb, readDb } from '@/lib/store';
import {
  FuneralPlan,
  ProviderCategory,
  SelectedProviderAllocation,
  ServiceRequest,
} from '@/lib/types';

function computeBudget(
  selected: SelectedProviderAllocation,
  contingencyAllowance: number,
  providers: ReturnType<typeof readDb>['providers']
) {
  let serviceTotal = 0;
  const pairs: Array<[string | undefined, string | undefined]> = [
    [selected.agencyId, selected.agencyServiceId],
    [selected.transportId, selected.transportServiceId],
    [selected.decorId, selected.decorServiceId],
  ];
  for (const [provId, srvId] of pairs) {
    if (!provId || !srvId) continue;
    const prov = providers.find((p) => p.id === provId);
    const srv = prov?.services.find((s) => s.id === srvId);
    if (srv) serviceTotal += srv.price;
  }
  return serviceTotal + Math.max(0, Number(contingencyAllowance) || 0);
}

export async function GET(request: NextRequest) {
  const db = readDb();
  const plannerUserId = request.nextUrl.searchParams.get('plannerUserId');
  const plans = plannerUserId
    ? db.plans.filter((p) => p.plannerUserId === plannerUserId)
    : db.plans;
  return NextResponse.json({ plans });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<FuneralPlan> & {
      syncServiceRequests?: boolean;
      plannerEmail?: string;
    };

    const now = new Date().toISOString();

    const { result } = mutateDb((draft) => {
      const selected = body.selectedProviders ?? {};
      const contingency = Number(body.contingencyAllowance ?? 5000);
      const estimatedBudget = computeBudget(selected, contingency, draft.providers);

      const ritual = draft.rituals.find((r) => r.name === body.ritualType);
      const defaultChecklistMap: Record<string, boolean> = {};
      if (ritual) {
        for (const item of ritual.defaultChecklist) {
          defaultChecklistMap[item] = body.checklistProgress?.[item] ?? false;
        }
      }

      const existingIdx = body.id
        ? draft.plans.findIndex((p) => p.id === body.id)
        : -1;

      let savedPlan: FuneralPlan;

      if (existingIdx >= 0) {
        const prev = draft.plans[existingIdx];
        savedPlan = {
          ...prev,
          ...body,
          id: prev.id,
          selectedProviders: selected,
          contingencyAllowance: contingency,
          estimatedBudget,
          checklistProgress:
            Object.keys(body.checklistProgress ?? {}).length > 0
              ? (body.checklistProgress as Record<string, boolean>)
              : Object.keys(prev.checklistProgress).length > 0
                ? prev.checklistProgress
                : defaultChecklistMap,
          updatedAt: now,
        };
        draft.plans[existingIdx] = savedPlan;
      } else {
        savedPlan = {
          id: generateId('plan'),
          plannerUserId: body.plannerUserId || 'user-planner-1',
          status: body.status || 'Draft',
          fullName: body.fullName || 'Untitled Plan',
          dateOfBirth: body.dateOfBirth || '',
          city: body.city || '',
          preferredLocation: body.preferredLocation || '',
          dispositionPreference: body.dispositionPreference || 'Cremation',
          emergencyContact: body.emergencyContact || '',
          ritualType: body.ritualType || 'Hindu',
          clergyPreference: body.clergyPreference || '',
          clergyContact: body.clergyContact || '',
          musicPreferences: body.musicPreferences || '',
          prayersAndReadings: body.prayersAndReadings || '',
          customsAndInstructions: body.customsAndInstructions || '',
          dressCodeOrTheme: body.dressCodeOrTheme || '',
          selectedProviders: selected,
          estimatedBudget,
          contingencyAllowance: contingency,
          documents: body.documents ?? [],
          personalNotes: body.personalNotes || '',
          nominee: {
            name: body.nominee?.name || '',
            relation: body.nominee?.relation || '',
            phone: body.nominee?.phone || '',
            email: body.nominee?.email || '',
            accessCode: body.nominee?.accessCode || generateAccessCode(),
          },
          checklistProgress: defaultChecklistMap,
          createdAt: now,
          updatedAt: now,
        };
        draft.plans.unshift(savedPlan);
      }

      // Sync service requests when requested or finalized
      if (body.syncServiceRequests) {
        const categories: Array<{
          category: ProviderCategory;
          providerId?: string;
          serviceId?: string;
        }> = [
          {
            category: 'Funeral Agency',
            providerId: selected.agencyId,
            serviceId: selected.agencyServiceId,
          },
          {
            category: 'Transportation',
            providerId: selected.transportId,
            serviceId: selected.transportServiceId,
          },
          {
            category: 'Flowers & Decor',
            providerId: selected.decorId,
            serviceId: selected.decorServiceId,
          },
        ];

        const plannerUser = draft.users.find(
          (u) => u.id === savedPlan.plannerUserId
        );

        for (const item of categories) {
          if (!item.providerId || !item.serviceId) continue;
          const provider = draft.providers.find(
            (p) => p.id === item.providerId
          );
          const service = provider?.services.find(
            (s) => s.id === item.serviceId
          );
          if (!provider || !service) continue;

          const existingReq = draft.requests.find(
            (r) =>
              r.planId === savedPlan.id &&
              r.providerId === provider.id &&
              r.category === item.category
          );

          if (existingReq) {
            existingReq.serviceName = service.name;
            existingReq.quotedPrice = service.price;
            existingReq.preferredLocation = savedPlan.preferredLocation;
            existingReq.ritualType = savedPlan.ritualType;
            existingReq.planHolderName = savedPlan.fullName;
            existingReq.updatedAt = now;
          } else {
            const newReq: ServiceRequest = {
              id: generateId('req'),
              planId: savedPlan.id,
              planHolderName: savedPlan.fullName,
              plannerEmail:
                body.plannerEmail ||
                plannerUser?.email ||
                'planner@legacycare.demo',
              providerId: provider.id,
              providerName: provider.name,
              category: item.category,
              serviceName: service.name,
              quotedPrice: service.price,
              preferredLocation: savedPlan.preferredLocation || savedPlan.city,
              ritualType: savedPlan.ritualType,
              notes:
                savedPlan.customsAndInstructions.slice(0, 120) ||
                'Advance care coordination request.',
              status: 'Pending',
              createdAt: now,
              updatedAt: now,
            };
            draft.requests.unshift(newReq);
          }
        }
      }

      if (savedPlan.status === 'Finalized') {
        draft.logs.unshift({
          id: generateId('log'),
          timestamp: now,
          severity: 'Info',
          category: 'Plan Compliance',
          actor: savedPlan.fullName,
          message: `Advance Plan #${savedPlan.id} saved/finalized with nominee code ${savedPlan.nominee.accessCode}.`,
          resolved: true,
        });
      }

      return savedPlan;
    });

    return NextResponse.json({ plan: result });
  } catch {
    return NextResponse.json(
      { error: 'Unable to save funeral plan.' },
      { status: 400 }
    );
  }
}
