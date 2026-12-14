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
    const products = await InventoryService.getProducts(organization_id);
    const warehouses = await InventoryService.getWarehouses(organization_id);
    return NextResponse.json({ products, warehouses });
  } catch (error: any) {
    const status = error.message?.includes('Não autenticado') ? 401 : (error.message?.includes('Acesso não autorizado') ? 403 : 500);
    return NextResponse.json({ error: error.message || 'Erro ao buscar produtos' }, { status });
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

    if (!body.name || !body.sku || body.costPrice === undefined || body.sellingPrice === undefined) {
      return NextResponse.json(
        { error: 'Campos obrigatórios: Nome, SKU, Preço de Custo e Preço de Venda.' },
        { status: 400 }
      );
    }

    const created = await InventoryService.createProduct(organization_id, {
      name: body.name,
      sku: body.sku,
      barcode: body.barcode || '',
      category: body.category || 'Geral',
      unit: body.unit || 'UN',
      costPrice: Number(body.costPrice),
      sellingPrice: Number(body.sellingPrice),
      minStock: Number(body.minStock || 10),
      currentStock: Number(body.currentStock || 0),
      warehouseId: body.warehouseId || '',
      location: body.location || '',
      batchTrackingEnabled: Boolean(body.batchTrackingEnabled),
      status: 'active'
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    const status = error.message?.includes('Não autenticado') ? 401 : (error.message?.includes('Acesso não autorizado') ? 403 : 500);
    return NextResponse.json({ error: error.message || 'Erro ao criar produto' }, { status });
  }
}
