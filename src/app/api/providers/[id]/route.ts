import { NextRequest, NextResponse } from 'next/server';
import { generateId, mutateDb } from '@/lib/store';
import { ServiceItem } from '@/lib/types';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = (await request.json()) as {
      action:
        | 'verify'
        | 'reject'
        | 'add-service'
        | 'toggle-service'
        | 'update-service'
        | 'delete-service';
      serviceId?: string;
      service?: Partial<ServiceItem>;
      actor?: string;
    };

    const now = new Date().toISOString();

    const { result } = mutateDb((draft) => {
      const provider = draft.providers.find((p) => p.id === id);
      if (!provider) return null;

      if (body.action === 'verify') {
        provider.verified = true;
        provider.status = 'Verified';
        draft.logs.unshift({
          id: generateId('log'),
          timestamp: now,
          severity: 'Info',
          category: 'Verification',
          actor: body.actor || 'Platform Admin',
          message: `Approved & verified provider "${provider.name}" (${provider.category}).`,
          resolved: true,
        });
      } else if (body.action === 'reject') {
        provider.verified = false;
        provider.status = 'Rejected';
        draft.logs.unshift({
          id: generateId('log'),
          timestamp: now,
          severity: 'Warning',
          category: 'Verification',
          actor: body.actor || 'Platform Admin',
          message: `Rejected verification for provider "${provider.name}".`,
          resolved: true,
        });
      } else if (body.action === 'add-service' && body.service?.name) {
        provider.services.push({
          id: generateId('srv'),
          name: body.service.name.trim(),
          description: body.service.description?.trim() || '',
          price: Math.max(0, Number(body.service.price) || 0),
          unit: body.service.unit?.trim() || 'per ceremony',
          available: body.service.available ?? true,
        });
      } else if (body.action === 'toggle-service' && body.serviceId) {
        const srv = provider.services.find((s) => s.id === body.serviceId);
        if (srv) srv.available = !srv.available;
      } else if (body.action === 'update-service' && body.serviceId) {
        const srv = provider.services.find((s) => s.id === body.serviceId);
        if (srv && body.service) {
          if (body.service.name !== undefined) srv.name = body.service.name;
          if (body.service.description !== undefined)
            srv.description = body.service.description;
          if (body.service.price !== undefined)
            srv.price = Math.max(0, Number(body.service.price) || 0);
          if (body.service.unit !== undefined) srv.unit = body.service.unit;
          if (body.service.available !== undefined)
            srv.available = body.service.available;
        }
      } else if (body.action === 'delete-service' && body.serviceId) {
        provider.services = provider.services.filter(
          (s) => s.id !== body.serviceId
        );
      }

      return provider;
    });

    if (!result) {
      return NextResponse.json(
        { error: 'Service provider not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ provider: result });
  } catch {
    return NextResponse.json(
      { error: 'Unable to update provider.' },
      { status: 400 }
    );
  }
}
