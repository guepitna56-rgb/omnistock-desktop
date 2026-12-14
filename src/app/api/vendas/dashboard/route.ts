import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('SALES_VIEW', auth.user);

    const stats = Database.getSalesDashboard(auth.org.id);

    return NextResponse.json(stats);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar dashboard comercial' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
