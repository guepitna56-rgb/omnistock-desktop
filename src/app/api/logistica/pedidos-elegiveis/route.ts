import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(_req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('MANIFESTS_VIEW', auth.user);

    const eligibleOrders = Database.getEligibleOrdersForLogistics(auth.org.id);
    return NextResponse.json(eligibleOrders);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar pedidos elegíveis para logística' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
