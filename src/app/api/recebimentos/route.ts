import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('RECEIPTS_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const purchase_order_id = searchParams.get('purchase_order_id') || undefined;
    const warehouse_id = searchParams.get('warehouse_id') || undefined;
    const search = searchParams.get('search') || undefined;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;
    const page = searchParams.get('page') ? Number(searchParams.get('page')) : 1;
    const pageSize = searchParams.get('pageSize') ? Number(searchParams.get('pageSize')) : 10;

    const result = Database.getPurchaseReceipts(auth.org.id, {
      purchase_order_id,
      warehouse_id,
      search,
      startDate,
      endDate,
      page,
      pageSize,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao listar recebimentos' },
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

    assertPermission('RECEIPTS_FINALIZE', auth.user);

    const body = await req.json();
    const {
      purchase_order_id,
      warehouse_id,
      items,
      supplier_document,
      supplier_document_date,
      notes,
      idempotency_key,
    } = body;

    const result = Database.processReceipt({
      organization_id: auth.org.id,
      purchase_order_id,
      warehouse_id,
      items,
      supplier_document,
      supplier_document_date,
      notes,
      user_id: auth.user.id,
      user_nome: auth.user.nome,
      idempotency_key,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao processar recebimento' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
