import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('INVENTORY_COUNT', auth.user);

    const body = await req.json();

    if (!body.product_id) {
      return NextResponse.json({ error: 'ID do produto é obrigatório' }, { status: 400 });
    }

    if (body.quantidade_contada === undefined || body.quantidade_contada === null) {
      return NextResponse.json({ error: 'Quantidade contada é obrigatória' }, { status: 400 });
    }

    const quantidadeContada = Number(body.quantidade_contada);
    if (isNaN(quantidadeContada) || quantidadeContada < 0) {
      return NextResponse.json({ error: 'Quantidade contada deve ser um número maior ou igual a zero' }, { status: 400 });
    }

    const result = Database.recordQuickMobileCount({
      organization_id: auth.org.id,
      product_id: body.product_id,
      quantidade_contada: quantidadeContada,
      warehouse_id: body.warehouse_id,
      location_id: body.location_id,
      session_id: body.session_id,
      motivo_divergencia: body.motivo_divergencia,
      observacao: body.observacao,
      user_id: auth.user.id,
      user_nome: auth.user.nome,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao registrar contagem mobile' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
