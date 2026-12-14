import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_CANCEL', auth.user);

    const { id } = await context.params;
    const body = await req.json();
    const reason = body.reason || 'Cancelado pelo usuário';

    const cancelled = Database.cancelAccountReceivable(auth.org.id, id, reason, auth.user.id);
    return NextResponse.json(cancelled);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao cancelar conta a receber' }, { status: 400 });
  }
}
