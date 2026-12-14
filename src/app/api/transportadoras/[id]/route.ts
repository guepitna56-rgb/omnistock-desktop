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

    assertPermission('CARRIERS_VIEW', auth.user);
    const { id } = await context.params;

    const carrier = Database.getCarrierById(auth.org.id, id);
    if (!carrier) {
      return NextResponse.json({ error: 'Transportadora não encontrada' }, { status: 404 });
    }

    return NextResponse.json(carrier);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao buscar transportadora' },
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

    assertPermission('CARRIERS_EDIT', auth.user);
    const { id } = await context.params;
    const body = await req.json();

    const carrier = Database.updateCarrier(auth.org.id, id, body, auth.user.id);
    return NextResponse.json(carrier);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar transportadora' },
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

    assertPermission('CARRIERS_DISABLE', auth.user);
    const { id } = await context.params;

    const carrier = Database.disableCarrier(auth.org.id, id, auth.user.id);
    return NextResponse.json(carrier);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao inativar transportadora' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
