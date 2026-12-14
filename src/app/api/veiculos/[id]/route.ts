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

    assertPermission('VEHICLES_VIEW', auth.user);
    const { id } = await context.params;

    const vehicle = Database.getVehicleById(auth.org.id, id);
    if (!vehicle) {
      return NextResponse.json({ error: 'Veículo não encontrado' }, { status: 404 });
    }

    return NextResponse.json(vehicle);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao buscar veículo' },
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

    assertPermission('VEHICLES_EDIT', auth.user);
    const { id } = await context.params;
    const body = await req.json();

    const vehicle = Database.updateVehicle(auth.org.id, id, body, auth.user.id);
    return NextResponse.json(vehicle);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar veículo' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('VEHICLES_DISABLE', auth.user);
    const { id } = await context.params;

    const vehicle = Database.disableVehicle(auth.org.id, id, auth.user.id);
    return NextResponse.json(vehicle);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao inativar veículo' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
