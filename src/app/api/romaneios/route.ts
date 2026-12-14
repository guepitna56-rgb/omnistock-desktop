import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';
import { DeliveryManifestStatus } from '@/lib/db/types';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('MANIFESTS_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const status = (searchParams.get('status') as DeliveryManifestStatus) || undefined;
    const driverId = searchParams.get('driverId') || undefined;
    const vehicleId = searchParams.get('vehicleId') || undefined;

    const manifests = Database.getManifests(auth.org.id, {
      status,
      driverId,
      vehicleId,
    });
    return NextResponse.json(manifests);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar romaneios' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('MANIFESTS_CREATE', auth.user);

    const body = await req.json();
    if (!body.order_ids || !Array.isArray(body.order_ids) || body.order_ids.length === 0) {
      return NextResponse.json(
        { error: 'Selecione pelo menos um pedido expedido para compor o romaneio' },
        { status: 400 }
      );
    }

    const manifest = Database.createManifest(
      auth.org.id,
      {
        order_ids: body.order_ids,
        warehouse_id: body.warehouse_id || undefined,
        carrier_id: body.carrier_id || undefined,
        driver_id: body.driver_id || undefined,
        vehicle_id: body.vehicle_id || undefined,
        notes: body.notes?.trim(),
      },
      auth.user.id
    );

    return NextResponse.json(manifest, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao criar romaneio' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
