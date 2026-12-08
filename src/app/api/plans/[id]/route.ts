import { NextRequest, NextResponse } from 'next/server';
import { mutateDb, readDb } from '@/lib/store';
import { FuneralPlan } from '@/lib/types';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = readDb();
  const plan = db.plans.find((p) => p.id === id);
  if (!plan) {
    return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
  }
  return NextResponse.json({ plan });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = (await request.json()) as Partial<FuneralPlan>;

    const { result } = mutateDb((draft) => {
      const idx = draft.plans.findIndex((p) => p.id === id);
      if (idx < 0) return null;
      const updated: FuneralPlan = {
        ...draft.plans[idx],
        ...body,
        id,
        updatedAt: new Date().toISOString(),
      };
      draft.plans[idx] = updated;
      return updated;
    });

    if (!result) {
      return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
    }
    return NextResponse.json({ plan: result });
  } catch {
    return NextResponse.json({ error: 'Invalid update.' }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { result } = mutateDb((draft) => {
    const idx = draft.plans.findIndex((p) => p.id === id);
    if (idx < 0) return false;
    draft.plans.splice(idx, 1);
    draft.requests = draft.requests.filter((r) => r.planId !== id);
    return true;
  });

  if (!result) {
    return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
