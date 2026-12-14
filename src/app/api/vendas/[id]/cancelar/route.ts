import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('SALES_CANCEL', auth.user);

    const { id } = await params;
    const body = await req.json();
    const cancelReason = body.cancel_reason || body.motivo || 'Cancelado pelo usuário';

    const cancelledOrder = Database.cancelSalesOrder(
      auth.org.id,
      id,
      cancelReason,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ order: cancelledOrder, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao cancelar pedido de venda' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
