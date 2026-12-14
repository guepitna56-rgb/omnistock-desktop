import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;

    const flow = Database.getCashFlow(auth.org.id, startDate, endDate);
    return NextResponse.json(flow);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao consultar fluxo de caixa' }, { status: 400 });
  }
}
