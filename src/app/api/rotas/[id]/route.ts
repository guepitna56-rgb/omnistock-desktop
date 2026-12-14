import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('ROUTES_VIEW', auth.user);
    const { id } = await context.params;

    const route = Database.getRouteById(auth.org.id, id);
    if (!route) {
      return NextResponse.json({ error: 'Rota não encontrada' }, { status: 404 });
    }

    return NextResponse.json(route);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao buscar rota' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
