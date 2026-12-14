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

    assertPermission('SALES_VIEW', auth.user);

    const { id } = await params;
    const order = Database.getSalesOrderById(auth.org.id, id);
    if (!order) {
      return NextResponse.json({ error: 'Pedido de venda não encontrado' }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao obter pedido de venda' },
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

    assertPermission('SALES_EDIT', auth.user);

    const { id } = await params;
    const body = await req.json();

    const updated = Database.updateSalesOrder(
      auth.org.id,
      id,
      body,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ order: updated, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar pedido de venda' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
