import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_VIEW', auth.user);

    const { id } = await context.params;
    const item = Database.getAccountReceivableById(auth.org.id, id);
    if (!item) return NextResponse.json({ error: 'Conta a receber não encontrada' }, { status: 404 });

    return NextResponse.json(item);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao consultar conta a receber' }, { status: 400 });
  }
}
