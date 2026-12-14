import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_TRANSFER', auth.user);

    const { id } = await params;
    const body = await req.json();
    const action = body.action; // 'RECEIVE' ou 'CANCEL'

    if (action === 'RECEIVE') {
      const transfer = Database.receiveStockTransfer({
        organization_id: auth.org.id,
        transfer_id: id,
        user_id: auth.user.id,
        user_nome: auth.user.nome,
      });
      return NextResponse.json({ success: true, transfer });
    } else if (action === 'CANCEL') {
      const transfer = Database.cancelStockTransfer({
        organization_id: auth.org.id,
        transfer_id: id,
        user_id: auth.user.id,
        user_nome: auth.user.nome,
      });
      return NextResponse.json({ success: true, transfer });
    } else {
      return NextResponse.json({ error: 'Ação inválida (esperado RECEIVE ou CANCEL)' }, { status: 400 });
    }
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao processar transferência' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
