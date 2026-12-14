import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const period = searchParams.get('period') || '30D';
    const customStart = searchParams.get('customStart') || undefined;
    const customEnd = searchParams.get('customEnd') || undefined;

    const dashboard = Database.getFinancialDashboard(auth.org.id, period, customStart, customEnd);
    return NextResponse.json(dashboard);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao carregar dashboard financeiro' }, { status: 400 });
  }
}
