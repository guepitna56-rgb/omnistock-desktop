import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('PURCHASES_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const supplier_id = searchParams.get('supplier_id') || undefined;
    const warehouse_id = searchParams.get('warehouse_id') || undefined;
    const status = (searchParams.get('status') as any) || undefined;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;
    const page = searchParams.get('page') ? Number(searchParams.get('page')) : 1;
    const pageSize = searchParams.get('pageSize') ? Number(searchParams.get('pageSize')) : 10;

    const result = Database.getPurchaseOrders(auth.org.id, {
      search,
      supplier_id,
      warehouse_id,
      status,
      startDate,
      endDate,
      page,
      pageSize,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao listar pedidos de compra' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('PURCHASES_CREATE', auth.user);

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

    const result = Database.createPurchaseOrder(
      {
        organization_id: auth.org.id,
        supplier_id,
        warehouse_id,
        order_date,
        expected_delivery_date,
        notes,
        discount: discount ? Number(discount) : 0,
        freight: freight ? Number(freight) : 0,
        other_costs: other_costs ? Number(other_costs) : 0,
      },
      items,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao criar pedido de compra' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
