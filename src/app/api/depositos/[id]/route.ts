import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('WAREHOUSE_VIEW', auth.user);

    const { id } = await params;
    const warehouse = Database.getWarehouseById(auth.org.id, id);
    if (!warehouse) {
      return NextResponse.json({ error: 'Depósito não encontrado' }, { status: 404 });
    }

    const locations = Database.getLocationsByWarehouse(auth.org.id, id);

    return NextResponse.json({ warehouse, locations });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar depósito' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('WAREHOUSE_EDIT', auth.user);

    const { id } = await params;
    const body = await req.json();

    const updated = Database.updateWarehouse(
      auth.org.id,
      id,
      {
        nome: body.nome?.trim(),
        codigo: body.codigo?.trim(),
        descricao: body.descricao?.trim(),
        endereco: body.endereco?.trim(),
        responsavel: body.responsavel?.trim(),
        status: body.status,
      },
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ warehouse: updated });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar depósito' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('WAREHOUSE_DISABLE', auth.user);

    const { id } = await params;
    Database.deleteWarehouse(auth.org.id, id, { id: auth.user.id, nome: auth.user.nome });

    return NextResponse.json({ success: true, message: 'Depósito excluído com sucesso' });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao excluir depósito' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
