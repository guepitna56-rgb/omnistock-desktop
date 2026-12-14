import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || undefined;
    const search = searchParams.get('search') || undefined;

    const batches = Database.getBatches(auth.org.id, { status, search });
    return NextResponse.json({ batches });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao listar lotes de estoque' },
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

    assertPermission('STOCK_ADJUST', auth.user);

    const body = await req.json();
    const { product_id, lote, data_fabricacao, data_validade, quantidade, warehouse_id, location_id, observacoes } = body;

    if (!product_id || !lote || !data_validade || !warehouse_id) {
      return NextResponse.json({ error: 'Produto, Lote, Data de Validade e Depósito são obrigatórios' }, { status: 400 });
    }

    const qtd = Number(quantidade);
    if (isNaN(qtd) || qtd <= 0) {
      return NextResponse.json({ error: 'Quantidade do lote deve ser maior que zero' }, { status: 400 });
    }

    const batch = Database.registerBatch(auth.org.id, {
      product_id,
      lote,
      data_fabricacao,
      data_validade,
      quantidade: qtd,
      warehouse_id,
      location_id,
      observacoes,
    });

    return NextResponse.json({ success: true, batch }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao cadastrar lote' },
      { status: 400 }
    );
  }
}
