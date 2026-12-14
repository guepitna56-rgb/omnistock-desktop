import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_ADJUST', auth.user);

    const body = await req.json();

    if (!body.product_id) {
      return NextResponse.json({ error: 'O produto é obrigatório' }, { status: 400 });
    }
    if (!body.warehouse_id) {
      return NextResponse.json({ error: 'O depósito é obrigatório' }, { status: 400 });
    }
    if (!body.location_id) {
      return NextResponse.json({ error: 'A localização física é obrigatória' }, { status: 400 });
    }

    const quantidade = Number(body.quantidade);
    if (isNaN(quantidade) || quantidade <= 0) {
      return NextResponse.json({ error: 'A quantidade do ajuste deve ser maior que zero' }, { status: 400 });
    }

    if (body.tipo !== 'AJUSTE_ENTRADA' && body.tipo !== 'AJUSTE_SAIDA') {
      return NextResponse.json({ error: 'Tipo de ajuste inválido (esperado AJUSTE_ENTRADA ou AJUSTE_SAIDA)' }, { status: 400 });
    }

    if (!body.motivo || !body.motivo.trim()) {
      return NextResponse.json({ error: 'O motivo do ajuste é obrigatório (ex: Avaria, Erro de contagem, Divergência)' }, { status: 400 });
    }

    const movement = Database.recordStockMovement({
      organization_id: auth.org.id,
      product_id: body.product_id,
      warehouse_id: body.warehouse_id,
      location_id: body.location_id,
      tipo: body.tipo,
      quantidade,
      motivo: body.motivo.trim(),
      observacao: body.observacao?.trim(),
      referencia: body.referencia?.trim(),
      user_id: auth.user.id,
      user_nome: auth.user.nome,
      idempotency_key: body.idempotency_key,
    });

    return NextResponse.json({
      success: true,
      movement,
      saldo_anterior: movement.saldo_anterior,
      saldo_posterior: movement.saldo_posterior,
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao registrar ajuste de estoque' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
