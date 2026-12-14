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

    assertPermission('SUPPLIERS_VIEW', auth.user);
    const { id } = await params;

    const list = Database.getProductSuppliers(auth.org.id, { supplier_id: id });
    return NextResponse.json(list);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar produtos do fornecedor' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('SUPPLIERS_EDIT', auth.user);
    const { id: supplier_id } = await params;
    const body = await req.json();

    const {
      product_id,
      supplier_product_code,
      last_cost,
      default_cost,
      minimum_purchase_quantity,
      lead_time_days,
      active,
    } = body;

    const item = Database.upsertProductSupplier(
      {
        organization_id: auth.org.id,
        supplier_id,
        product_id,
        supplier_product_code,
        last_cost: last_cost ? Number(last_cost) : undefined,
        default_cost: default_cost ? Number(default_cost) : undefined,
        minimum_purchase_quantity: minimum_purchase_quantity ? Number(minimum_purchase_quantity) : undefined,
        lead_time_days: lead_time_days ? Number(lead_time_days) : undefined,
        active: active !== undefined ? active : true,
      },
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json(item, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao vincular produto ao fornecedor' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
