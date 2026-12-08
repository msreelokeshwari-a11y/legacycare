import { NextRequest, NextResponse } from 'next/server';
import { readDb } from '@/lib/store';

export async function GET() {
  const db = readDb();
  const demoNominees = db.plans
    .filter((p) => p.nominee.accessCode)
    .map((p) => ({
      planId: p.id,
      planHolderName: p.fullName,
      ritualType: p.ritualType,
      status: p.status,
      nomineeName: p.nominee.name,
      nomineeEmail: p.nominee.email,
      accessCode: p.nominee.accessCode,
    }));

  return NextResponse.json({ demoNominees });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      accessCode?: string;
    };

    const email = (body.email ?? '').trim().toLowerCase();
    const code = (body.accessCode ?? '').trim().toUpperCase();

    if (!email && !code) {
      return NextResponse.json(
        { error: 'Please enter a nominee email or access code.' },
        { status: 400 }
      );
    }

    const db = readDb();
    const matched = db.plans.find((p) => {
      const codeMatch =
        code.length > 0 && p.nominee.accessCode.toUpperCase() === code;
      const emailMatch =
        email.length > 0 && p.nominee.email.toLowerCase() === email;
      if (code && email) return codeMatch && emailMatch;
      return codeMatch || emailMatch;
    });

    if (!matched) {
      return NextResponse.json(
        {
          error:
            'No funeral plan matched that nominee email or access code. Try demo code LC-4829 or LC-7315.',
        },
        { status: 404 }
      );
    }

    const selected = matched.selectedProviders;
    const allocations = [
      {
        roleLabel: 'Funeral Agency',
        providerId: selected.agencyId,
        serviceId: selected.agencyServiceId,
      },
      {
        roleLabel: 'Transportation',
        providerId: selected.transportId,
        serviceId: selected.transportServiceId,
      },
      {
        roleLabel: 'Flowers & Decor',
        providerId: selected.decorId,
        serviceId: selected.decorServiceId,
      },
    ]
      .map((slot) => {
        if (!slot.providerId) return null;
        const provider = db.providers.find((p) => p.id === slot.providerId);
        if (!provider) return null;
        const service = provider.services.find((s) => s.id === slot.serviceId);
        const req = db.requests.find(
          (r) => r.planId === matched.id && r.providerId === provider.id
        );
        return {
          roleLabel: slot.roleLabel,
          provider,
          service: service ?? null,
          requestStatus: req?.status ?? 'Not Requested',
        };
      })
      .filter(Boolean);

    const ritual = db.rituals.find((r) => r.name === matched.ritualType);

    return NextResponse.json({
      plan: matched,
      allocations,
      ritual: ritual ?? null,
    });
  } catch {
    return NextResponse.json(
      { error: 'Invalid lookup request.' },
      { status: 400 }
    );
  }
}
