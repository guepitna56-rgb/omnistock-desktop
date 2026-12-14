import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('INVENTORY_VIEW', auth.user);

    const { id } = await params;
    const session = Database.getInventorySessionById(auth.org.id, id);
    if (!session) {
      return NextResponse.json({ error: 'Sessão de inventário não encontrada' }, { status: 404 });
    }

    const items = Database.getInventoryItems(auth.org.id, id);
    const wh = Database.getWarehouseById(auth.org.id, session.warehouse_id);

    return NextResponse.json({
      session: {
        ...session,
        deposito_nome: wh?.nome || '---',
      },
      items,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar detalhes do inventário' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
