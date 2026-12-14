import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('SHIPPING_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || undefined;
    const search = searchParams.get('search') || undefined;

    const queue = Database.getShipmentQueue(auth.org.id, {
      status,
      search,
    });

    return NextResponse.json(queue);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar fila de expedição' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
