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

    assertPermission('PURCHASES_CANCEL', auth.user);
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const motivo = body?.motivo || 'Cancelado pelo usuário';

    const cancelledOrder = Database.cancelPurchaseOrder(
      auth.org.id,
      id,
      motivo,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json(cancelledOrder);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao cancelar pedido de compra' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
