import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('MANIFESTS_VIEW', auth.user);
    const { id } = await context.params;

    const manifest = Database.getManifestById(auth.org.id, id);
    if (!manifest) {
      return NextResponse.json({ error: 'Romaneio não encontrado' }, { status: 404 });
    }

    return NextResponse.json(manifest);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao buscar romaneio' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('MANIFESTS_EDIT', auth.user);
    const { id } = await context.params;
    const body = await req.json();

    const manifest = Database.assignDriverAndVehicleToManifest(
      auth.org.id,
      id,
      {
        driver_id: body.driver_id,
        vehicle_id: body.vehicle_id,
        carrier_id: body.carrier_id,
      },
      auth.user.id
    );

    return NextResponse.json(manifest);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atribuir recursos ao romaneio' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
