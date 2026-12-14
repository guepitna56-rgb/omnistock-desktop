import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET() {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_VIEW', auth.user);

    const radar = Database.getBatchExpiryRadar(auth.org.id);
    return NextResponse.json(radar);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar radar de validade FEFO' },
      { status: 500 }
    );
  }
}
