import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';
import { DeliveryRouteStatus } from '@/lib/db/types';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('ROUTES_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const status = (searchParams.get('status') as DeliveryRouteStatus) || undefined;
    const driverId = searchParams.get('driverId') || undefined;

    const routes = Database.getRoutes(auth.org.id, { status, driverId });
    return NextResponse.json(routes);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar rotas' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('ROUTES_CREATE', auth.user);

    const body = await req.json();
    if (!body.manifest_id) {
      return NextResponse.json({ error: 'manifest_id é obrigatório' }, { status: 400 });
    }

    const route = Database.createRouteFromManifest(
      auth.org.id,
      body.manifest_id,
      {
        driver_id: body.driver_id,
        vehicle_id: body.vehicle_id,
        stop_order_ids: body.stop_order_ids,
        notes: body.notes?.trim(),
      },
      auth.user.id
    );

    return NextResponse.json(route, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao criar rota' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
