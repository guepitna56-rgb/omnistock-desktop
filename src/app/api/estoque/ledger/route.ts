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
    const search = searchParams.get('search') || undefined;
    const tipo_evento = (searchParams.get('tipo_evento') as any) || undefined;
    const product_id = searchParams.get('product_id') || undefined;
    const user_id = searchParams.get('user_id') || undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 50;

    const data = Database.getLedgerEvents(auth.org.id, {
      search,
      tipo_evento,
      product_id,
      user_id,
      limit,
    });

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar livro-razão de eventos de estoque' },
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

    assertPermission('STOCK_VIEW', auth.user);

    const body = await req.json();
    const { tipo_evento, product_id, quantidade, motivo, documento_referencia, warehouse_id, location_id, observacoes } = body;

    if (!tipo_evento || !product_id || quantidade === undefined || !motivo) {
      return NextResponse.json(
        { error: 'Parâmetros obrigatórios ausentes: tipo_evento, product_id, quantidade, motivo.' },
        { status: 400 }
      );
    }

    const event = Database.recordStockEvent({
      orgId: auth.org.id,
      tipo_evento,
      product_id,
      quantidade: Number(quantidade),
      user_id: auth.user.id,
      user_nome: auth.user.nome,
      warehouse_id,
      location_id,
      motivo,
      documento_referencia,
      observacoes
    });

    return NextResponse.json({
      success: true,
      event,
      message: `Evento ${event.event_number} gravado com sucesso no livro-razão imutável.`
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao gravar evento de movimentação' },
      { status: 500 }
    );
  }
}
