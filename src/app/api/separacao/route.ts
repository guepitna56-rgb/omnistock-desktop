import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('PICKING_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || undefined;
    const priority = searchParams.get('priority') || undefined;
    const search = searchParams.get('search') || undefined;

    const queue = Database.getPickingQueue(auth.org.id, {
      status,
      priority,
      search,
    });

    return NextResponse.json(queue);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar fila de separação' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
