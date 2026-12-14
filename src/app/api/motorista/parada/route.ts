import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';
import { RouteStopStatus } from '@/lib/db/types';

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('ROUTES_START', auth.user);

    const body = await req.json();
    if (!body.stop_id || !body.status) {
      return NextResponse.json({ error: 'stop_id e status são obrigatórios' }, { status: 400 });
    }

    const stop = Database.updateStopStatus(
      auth.org.id,
      body.stop_id,
      body.status as RouteStopStatus,
      body.observacoes,
      auth.user.id
    );

    return NextResponse.json(stop);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar status da parada' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
