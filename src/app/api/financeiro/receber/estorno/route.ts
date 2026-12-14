import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_REFUND', auth.user);

    const body = await req.json();
    if (!body.payment_id) {
      return NextResponse.json({ error: 'ID do recebimento é obrigatório para estorno' }, { status: 400 });
    }
    const reason = body.reason?.trim() || 'Estorno solicitado pelo usuário';

    const reversed = Database.reverseReceivablePayment(auth.org.id, body.payment_id, reason, auth.user.id);
    return NextResponse.json(reversed);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao realizar estorno de recebimento' }, { status: 400 });
  }
}
