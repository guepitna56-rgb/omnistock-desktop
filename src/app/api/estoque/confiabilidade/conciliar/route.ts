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
    const { product_id, quantidade_real, motivo, warehouse_id, location_id } = body;

    if (!product_id) {
      return NextResponse.json({ error: 'Produto é obrigatório' }, { status: 400 });
    }

    if (quantidade_real === undefined || quantidade_real === null || isNaN(Number(quantidade_real))) {
      return NextResponse.json({ error: 'Quantidade física real é obrigatória' }, { status: 400 });
    }

    if (!motivo || !motivo.trim()) {
      return NextResponse.json({ error: 'Motivo da conciliação é obrigatório para auditoria' }, { status: 400 });
    }

    const result = Database.reconcileProductStock(auth.org.id, {
      product_id,
      quantidade_real: Number(quantidade_real),
      motivo: motivo.trim(),
      user_id: auth.user.id,
      user_nome: auth.user.nome || auth.user.email,
      warehouse_id,
      location_id,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao conciliar estoque do produto' },
      { status: 400 }
    );
  }
}
