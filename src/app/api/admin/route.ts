import { NextRequest, NextResponse } from 'next/server';
import { generateId, mutateDb, readDb, resetDb } from '@/lib/store';

export async function GET() {
  const db = readDb();

  const totalPlans = db.plans.length;
  const finalizedPlans = db.plans.filter((p) => p.status === 'Finalized').length;
  const verifiedProviders = db.providers.filter(
    (p) => p.verified && p.status === 'Verified'
  ).length;
  const pendingProviders = db.providers.filter(
    (p) => p.status === 'Pending'
  ).length;
  const activeRequests = db.requests.filter(
    (r) => r.status === 'Pending' || r.status === 'Confirmed'
  ).length;
  const completedRequests = db.requests.filter(
    (r) => r.status === 'Completed'
  ).length;
  const openEscalations = db.logs.filter(
    (l) => !l.resolved && (l.severity === 'Escalation' || l.severity === 'Warning')
  ).length;

  return NextResponse.json({
    kpis: {
      totalPlans,
      finalizedPlans,
      verifiedProviders,
      pendingProviders,
      activeRequests,
      completedRequests,
      openEscalations,
    },
    providers: db.providers,
    rituals: db.rituals,
    logs: db.logs,
    requests: db.requests,
    plans: db.plans.map((p) => ({
      id: p.id,
      fullName: p.fullName,
      ritualType: p.ritualType,
      status: p.status,
      estimatedBudget: p.estimatedBudget,
      city: p.city,
      updatedAt: p.updatedAt,
    })),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      action:
        | 'add-ritual'
        | 'toggle-ritual'
        | 'resolve-log'
        | 'add-log'
        | 'reset-demo';
      name?: string;
      description?: string;
      defaultCustoms?: string;
      defaultChecklist?: string[];
      ritualId?: string;
      logId?: string;
      severity?: 'Info' | 'Warning' | 'Escalation';
      category?:
        | 'Verification'
        | 'Data Privacy'
        | 'Provider SLA'
        | 'Plan Compliance';
      message?: string;
    };

    if (body.action === 'reset-demo') {
      const fresh = resetDb();
      return NextResponse.json({ ok: true, counts: { plans: fresh.plans.length } });
    }

    const now = new Date().toISOString();
    const { result } = mutateDb((draft) => {
      if (body.action === 'add-ritual' && body.name?.trim()) {
        const ritual = {
          id: generateId('rit'),
          name: body.name.trim(),
          description:
            body.description?.trim() ||
            'Custom cultural or faith ceremony template.',
          defaultCustoms:
            body.defaultCustoms?.trim() ||
            'Respectful attire and family-guided ceremony order.',
          defaultChecklist:
            body.defaultChecklist && body.defaultChecklist.length > 0
              ? body.defaultChecklist
              : [
                  'Obtain official death certificate & permits',
                  'Confirm officiant / family lead and venue',
                  'Coordinate funeral agency, transport & florals',
                ],
          active: true,
        };
        draft.rituals.push(ritual);
        draft.logs.unshift({
          id: generateId('log'),
          timestamp: now,
          severity: 'Info',
          category: 'Plan Compliance',
          actor: 'Platform Admin',
          message: `Added ritual category "${ritual.name}".`,
          resolved: true,
        });
        return ritual;
      }

      if (body.action === 'toggle-ritual' && body.ritualId) {
        const rit = draft.rituals.find((r) => r.id === body.ritualId);
        if (rit) {
          rit.active = !rit.active;
          return rit;
        }
      }

      if (body.action === 'resolve-log' && body.logId) {
        const log = draft.logs.find((l) => l.id === body.logId);
        if (log) {
          log.resolved = !log.resolved;
          return log;
        }
      }

      if (body.action === 'add-log' && body.message?.trim()) {
        const log = {
          id: generateId('log'),
          timestamp: now,
          severity: body.severity ?? 'Escalation',
          category: body.category ?? 'Plan Compliance',
          actor: 'Dr. Kavita Nair (Admin)',
          message: body.message.trim(),
          resolved: false,
        };
        draft.logs.unshift(log);
        return log;
      }

      return null;
    });

    return NextResponse.json({ ok: true, result });
  } catch {
    return NextResponse.json(
      { error: 'Unable to execute admin action.' },
      { status: 400 }
    );
  }
}
