import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('ROUTES_FINISH', auth.user);
    const { id } = await context.params;

    const route = Database.finishRoute(auth.org.id, id, auth.user.id);
    return NextResponse.json(route);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao finalizar rota de entrega' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
