import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';
import { DeliveryStatus } from '@/lib/db/types';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('DELIVERIES_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const status = (searchParams.get('status') as DeliveryStatus) || undefined;
    const salesOrderId = searchParams.get('salesOrderId') || undefined;
    const manifestId = searchParams.get('manifestId') || undefined;

    const deliveries = Database.getDeliveries(auth.org.id, {
      status,
      salesOrderId,
      manifestId,
    });
    return NextResponse.json(deliveries);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar entregas' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
