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

    assertPermission('PURCHASES_VIEW', auth.user);
    const { id } = await params;

    const detail = Database.getPurchaseOrderById(auth.org.id, id);
    if (!detail) {
      return NextResponse.json({ error: 'Pedido de compra não encontrado' }, { status: 404 });
    }

    return NextResponse.json(detail);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar pedido de compra' },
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

    assertPermission('PURCHASES_EDIT', auth.user);
    const { id } = await params;
    const body = await req.json();

    const {
      supplier_id,
      warehouse_id,
      order_date,
      expected_delivery_date,
      notes,
      discount,
      freight,
      other_costs,
      items,
    } = body;

    const result = Database.updatePurchaseOrder(
      auth.org.id,
      id,
      {
        supplier_id,
        warehouse_id,
        order_date,
        expected_delivery_date,
        notes,
        discount: discount !== undefined ? Number(discount) : undefined,
        freight: freight !== undefined ? Number(freight) : undefined,
        other_costs: other_costs !== undefined ? Number(other_costs) : undefined,
      },
      items,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar pedido de compra' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
