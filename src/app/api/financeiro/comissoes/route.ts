import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('COMMISSIONS_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const sellerId = searchParams.get('sellerId') || undefined;
    const status = searchParams.get('status') || undefined;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;

    const commissions = Database.getCommissions(auth.org.id, {
      sellerId,
      status,
      startDate,
      endDate,
    });
    return NextResponse.json(commissions);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao consultar comissões' }, { status: 400 });
  }
}
