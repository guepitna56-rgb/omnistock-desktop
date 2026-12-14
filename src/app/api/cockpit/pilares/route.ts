import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_VIEW', auth.user);

    // Garante as sementes demonstrativas dos pilares
    Database.seedDor4DemoScenario(auth.org.id);
    Database.seedDor5DemoScenario(auth.org.id);
    Database.seedDor6DemoScenario(auth.org.id);

    const data = Database.getSystemPillarsCockpit(auth.org.id);

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar cockpit dos 8 pilares' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
