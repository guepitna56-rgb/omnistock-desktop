import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('INVENTORY_CREATE', auth.user);

    const body = await req.json().catch(() => ({}));
    const { product_ids, warehouse_id, nome } = body;

    const result = Database.createRecheckMission(auth.org.id, {
      product_ids,
      warehouse_id,
      nome,
      user_id: auth.user.id,
      user_nome: auth.user.nome || auth.user.email,
    });

    return NextResponse.json({
      success: true,
      message: `Missão de recontagem criada com sucesso contendo ${result.total_itens_incluidos} item(ns).`,
      session: result.session,
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao gerar missão de recontagem' },
      { status: 400 }
    );
  }
}
