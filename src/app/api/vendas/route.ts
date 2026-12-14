import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('SALES_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const status = (searchParams.get('status') as any) || undefined;
    const customer_id = searchParams.get('customer_id') || undefined;
    const seller_id = searchParams.get('seller_id') || undefined;
    const warehouse_id = searchParams.get('warehouse_id') || undefined;
    const start_date = searchParams.get('start_date') || undefined;
    const end_date = searchParams.get('end_date') || undefined;

    const orders = Database.getSalesOrders(auth.org.id, {
      search,
      status,
      customer_id,
      seller_id,
      warehouse_id,
      start_date,
      end_date,
    });

    return NextResponse.json({ orders, total: orders.length });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao listar pedidos de venda' },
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

    assertPermission('SALES_CREATE', auth.user);

    const body = await req.json();

    const rawItems = body.items || body.itens || [];
    const normalizedItems = rawItems.map((item: any) => ({
      product_id: item.product_id,
      quantity: item.quantity !== undefined ? Number(item.quantity) : Number(item.quantidade || 0),
      unit_price: item.unit_price !== undefined ? Number(item.unit_price) : item.preco_unitario !== undefined ? Number(item.preco_unitario) : undefined,
      discount: item.discount !== undefined ? Number(item.discount) : item.desconto !== undefined ? Number(item.desconto) : undefined,
      notes: item.notes || item.observacoes,
    }));

    const orderData = {
      ...body,
      seller_id: body.seller_id || auth.user.id,
      payment_method: body.payment_method || body.forma_pagamento,
      payment_terms: body.payment_terms || body.condicoes_pagamento,
      notes: body.notes || body.observacoes,
      items: normalizedItems,
    };

    const order = Database.createSalesOrder(
      auth.org.id,
      orderData,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ order, success: true }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao criar pedido de venda' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
