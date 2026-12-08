import { NextRequest, NextResponse } from 'next/server';
import { readDb } from '@/lib/store';

export async function GET(request: NextRequest) {
  const db = readDb();
  const activeOnly = request.nextUrl.searchParams.get('activeOnly') === 'true';
  const rituals = activeOnly
    ? db.rituals.filter((r) => r.active)
    : db.rituals;
  return NextResponse.json({ rituals });
}
