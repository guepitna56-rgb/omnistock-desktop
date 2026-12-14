import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('ROUTES_EDIT', auth.user);
    const { id } = await context.params;
    const body = await req.json();

    if (!body.stop_ids || !Array.isArray(body.stop_ids)) {
      return NextResponse.json({ error: 'stop_ids em formato array é obrigatório' }, { status: 400 });
    }

    const reorderedStops = Database.reorderRouteStops(auth.org.id, id, body.stop_ids, auth.user.id);
    return NextResponse.json(reorderedStops);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao reordenar paradas' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
