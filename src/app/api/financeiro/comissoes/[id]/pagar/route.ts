import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('COMMISSIONS_MANAGE', auth.user);

    const { id } = await context.params;
    const paid = Database.payCommission(auth.org.id, id, auth.user.id);
    return NextResponse.json(paid);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao pagar comissão' }, { status: 400 });
  }
}
