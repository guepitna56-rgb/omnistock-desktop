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

    assertPermission('SALES_APPROVE', auth.user);

    const { id } = await params;
    let idempotencyKey: string | undefined = undefined;

    try {
      const body = await req.json();
      idempotencyKey = body.idempotency_key;
    } catch {
      // Body opcional
    }

    const approvedOrder = Database.approveSalesOrder(
      auth.org.id,
      id,
      { id: auth.user.id, nome: auth.user.nome },
      idempotencyKey
    );

    return NextResponse.json({ order: approvedOrder, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao aprovar pedido de venda' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
