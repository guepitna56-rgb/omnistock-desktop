import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('PICKING_PRIORITY_SET', auth.user);

    const body = await req.json();
    if (!body.order_id || !body.priority) {
      return NextResponse.json(
        { error: 'ID do pedido e nova prioridade são obrigatórios' },
        { status: 400 }
      );
    }

    const result = Database.updateSalesOrderPriority(
      auth.org.id,
      body.order_id,
      body.priority,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ ...result, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar prioridade' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
