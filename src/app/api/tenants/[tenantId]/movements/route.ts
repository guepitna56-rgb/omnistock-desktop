import { NextResponse } from 'next/server';
import { InventoryService } from '@/lib/services/inventory-service';
import { assertTenantAccess } from '@/lib/auth/session';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ tenantId: string }> }
) {
  try {
    const { tenantId } = await params;
    const { org } = await assertTenantAccess(tenantId);
    const organization_id = org.id;
    const movements = await InventoryService.getMovements(organization_id);
    return NextResponse.json({ movements });
  } catch (error: any) {
    const status = error.message?.includes('Não autenticado') ? 401 : (error.message?.includes('Acesso não autorizado') ? 403 : 500);
    return NextResponse.json({ error: error.message || 'Erro ao buscar movimentações' }, { status });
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

    if (!body.productId || !body.type || !body.quantity || body.quantity <= 0) {
      return NextResponse.json(
        { error: 'Parâmetros inválidos: Produto, Tipo e Quantidade maior que zero são obrigatórios.' },
        { status: 400 }
      );
    }

    const result = await InventoryService.registerMovement(organization_id, {
      productId: body.productId,
      type: body.type,
      quantity: Number(body.quantity),
      reason: body.reason || 'Movimentação manual de estoque',
      documentNumber: body.documentNumber,
      warehouseId: body.warehouseId,
      warehouseName: body.warehouseName,
      batchNumber: body.batchNumber,
      user: body.user || {
        uid: 'user-op',
        name: 'Operador de Estoque',
        email: 'operador@empresa.com'
      }
    });

    if (!result.success) {
      return NextResponse.json({ error: (result as any).error }, { status: 400 });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    const status = error.message?.includes('Não autenticado') ? 401 : (error.message?.includes('Acesso não autorizado') ? 403 : 500);
    return NextResponse.json({ error: error.message || 'Erro ao registrar movimentação' }, { status });
  }
}
