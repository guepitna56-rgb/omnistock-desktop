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

    assertPermission('DRIVERS_VIEW', auth.user);
    const { id } = await context.params;

    const driver = Database.getDriverById(auth.org.id, id);
    if (!driver) {
      return NextResponse.json({ error: 'Motorista não encontrado' }, { status: 404 });
    }

    return NextResponse.json(driver);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao buscar motorista' },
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

    assertPermission('DRIVERS_EDIT', auth.user);
    const { id } = await context.params;
    const body = await req.json();

    const driver = Database.updateDriver(auth.org.id, id, body, auth.user.id);
    return NextResponse.json(driver);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar motorista' },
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

    assertPermission('DRIVERS_DISABLE', auth.user);
    const { id } = await context.params;

    const driver = Database.disableDriver(auth.org.id, id, auth.user.id);
    return NextResponse.json(driver);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao inativar motorista' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
