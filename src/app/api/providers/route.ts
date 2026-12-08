import { NextRequest, NextResponse } from 'next/server';
import { generateId, mutateDb, readDb } from '@/lib/store';
import { ProviderCategory, ServiceProvider } from '@/lib/types';

export async function GET(request: NextRequest) {
  const db = readDb();
  const verifiedOnly =
    request.nextUrl.searchParams.get('verifiedOnly') === 'true';
  const providers = verifiedOnly
    ? db.providers.filter((p) => p.verified && p.status === 'Verified')
    : db.providers;
  return NextResponse.json({ providers });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name: string;
      category: ProviderCategory;
      city: string;
      contactPerson: string;
      phone: string;
      email: string;
      address: string;
      description: string;
      initialServiceName?: string;
      initialServicePrice?: number;
    };

    if (!body.name || !body.category || !body.email) {
      return NextResponse.json(
        { error: 'Provider name, category, and email are required.' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const { result } = mutateDb((draft) => {
      const provider: ServiceProvider = {
        id: generateId('prov'),
        name: body.name.trim(),
        category: body.category,
        city: body.city?.trim() || 'Bengaluru',
        contactPerson: body.contactPerson?.trim() || body.name.trim(),
        phone: body.phone?.trim() || '+91 98000 00000',
        email: body.email.trim(),
        address: body.address?.trim() || '',
        description: body.description?.trim() || '',
        verified: false,
        status: 'Pending',
        rating: 5.0,
        createdAt: now,
        services: body.initialServiceName
          ? [
              {
                id: generateId('srv'),
                name: body.initialServiceName.trim(),
                description: 'Initial transparent service package.',
                price: Number(body.initialServicePrice) || 10000,
                unit: 'flat package',
                available: true,
              },
            ]
          : [],
      };
      draft.providers.push(provider);
      draft.logs.unshift({
        id: generateId('log'),
        timestamp: now,
        severity: 'Info',
        category: 'Verification',
        actor: provider.name,
        message: `Provider "${provider.name}" (${provider.category}) submitted application for admin review.`,
        resolved: false,
      });
      return provider;
    });

    return NextResponse.json({ provider: result }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to register provider.' },
      { status: 400 }
    );
  }
}
