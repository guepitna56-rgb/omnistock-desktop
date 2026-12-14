import { NextResponse } from 'next/server';
import { OrderService } from '@/modules/orders/order-service';
import { assertTenantAccess } from '@/lib/auth/session';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ tenantId: string }> }
) {
  try {
    const { tenantId } = await params;
    const { org } = await assertTenantAccess(tenantId);
    const organization_id = org.id;
    const orders = await OrderService.getOrders(organization_id);
    return NextResponse.json({ orders });
  } catch (error: any) {
    const status = error.message?.includes('Não autenticado') ? 401 : (error.message?.includes('Acesso não autorizado') ? 403 : 500);
    return NextResponse.json({ error: error.message || 'Erro ao buscar pedidos' }, { status });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ tenantId: string }> }
) {
  try {
    const { tenantId } = await params;
    const { org } = await assertTenantAccess(tenantId);
    const organization_id = org.id;
    const body = await req.json();

    if (!body.customerName || !body.items || body.items.length === 0) {
      return NextResponse.json({ error: 'Cliente e itens são obrigatórios' }, { status: 400 });
    }

    const orderNumber = `PED-${Math.floor(1000 + Math.random() * 9000)}`;
    const subtotal = body.items.reduce((acc: number, item: any) => acc + (item.quantityRequested * item.unitPrice), 0);
    const discount = body.discount || 0;
    const total = subtotal - discount;

    const created = await OrderService.createOrder(organization_id, {
      orderNumber,
      customerId: body.customerId || `cli-${Date.now()}`,
      customerName: body.customerName,
      sellerName: body.sellerName || 'Vendedor Padrão',
      status: 'CONFIRMED', // Pronto para a esteira operacional de separação
      items: body.items.map((i: any, idx: number) => ({
        id: `item-${Date.now()}-${idx}`,
        orderId: '',
        productId: i.productId,
        productName: i.productName,
        sku: i.sku,
        quantityRequested: Number(i.quantityRequested),
        quantitySeparated: 0,
        quantityChecked: 0,
        unitPrice: Number(i.unitPrice),
        discount: 0,
        totalPrice: Number(i.quantityRequested) * Number(i.unitPrice),
        location: i.location || 'Localização Geral'
      })),
      subtotal,
      discount,
      total,
      notes: body.notes || ''
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    const status = error.message?.includes('Não autenticado') ? 401 : (error.message?.includes('Acesso não autorizado') ? 403 : 500);
    return NextResponse.json({ error: error.message || 'Erro ao criar pedido' }, { status });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ tenantId: string }> }
) {
  try {
    const { tenantId } = await params;
    const { org } = await assertTenantAccess(tenantId);
    const organization_id = org.id;
    const body = await req.json();

    if (!body.orderId) {
      return NextResponse.json({ error: 'orderId é obrigatório' }, { status: 400 });
    }

    // Se estiver atualizando quantidade separada de um item no picking
    if (body.action === 'SEPARATE_ITEM') {
      const updated = await OrderService.updateItemSeparated(organization_id, body.orderId, body.itemId, body.quantitySeparated);
      return NextResponse.json(updated);
    }

    // Se estiver mudando o status geral do pedido
    if (body.status) {
      const updated = await OrderService.updateOrderStatus(organization_id, body.orderId, body.status);
      return NextResponse.json(updated);
    }

    return NextResponse.json({ error: 'Ação não reconhecida' }, { status: 400 });
  } catch (error: any) {
    const status = error.message?.includes('Não autenticado') ? 401 : (error.message?.includes('Acesso não autorizado') ? 403 : 500);
    return NextResponse.json({ error: error.message || 'Erro ao atualizar pedido' }, { status });
  }
}
