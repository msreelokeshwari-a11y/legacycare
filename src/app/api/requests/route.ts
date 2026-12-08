import { NextRequest, NextResponse } from 'next/server';
import { generateId, mutateDb, readDb } from '@/lib/store';
import { ServiceRequestStatus } from '@/lib/types';

export async function GET(request: NextRequest) {
  const db = readDb();
  const providerId = request.nextUrl.searchParams.get('providerId');
  const planId = request.nextUrl.searchParams.get('planId');

  let requests = db.requests;
  if (providerId) {
    requests = requests.filter((r) => r.providerId === providerId);
  }
  if (planId) {
    requests = requests.filter((r) => r.planId === planId);
  }

  return NextResponse.json({ requests });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      requestId: string;
      status: ServiceRequestStatus;
      actor?: string;
    };

    if (!body.requestId || !body.status) {
      return NextResponse.json(
        { error: 'requestId and status are required.' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const { result } = mutateDb((draft) => {
      const req = draft.requests.find((r) => r.id === body.requestId);
      if (!req) return null;
      req.status = body.status;
      req.updatedAt = now;

      draft.logs.unshift({
        id: generateId('log'),
        timestamp: now,
        severity: body.status === 'Declined' ? 'Warning' : 'Info',
        category: 'Provider SLA',
        actor: body.actor || req.providerName,
        message: `${req.providerName} marked request "${req.serviceName}" for ${req.planHolderName} as ${body.status}.`,
        resolved: body.status !== 'Declined',
      });

      return req;
    });

    if (!result) {
      return NextResponse.json(
        { error: 'Service request not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ request: result });
  } catch {
    return NextResponse.json(
      { error: 'Invalid request update.' },
      { status: 400 }
    );
  }
}
