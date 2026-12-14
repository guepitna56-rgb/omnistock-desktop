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

    assertPermission('STOCK_HISTORY_VIEW', auth.user);

    const { id } = await params;
    const movement = Database.getMovementById(auth.org.id, id);
    if (!movement) {
      return NextResponse.json({ error: 'Movimentação não encontrada' }, { status: 404 });
    }

    return NextResponse.json({ movement });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar detalhes da movimentação' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}

export async function PUT() {
  try {
    return NextResponse.json(
      { error: 'Movimentações de estoque são estritamente imutáveis e não podem ser editadas' },
      { status: 405 }
    );
  } catch {
    return NextResponse.json({ error: 'Método não permitido' }, { status: 405 });
  }
}

export async function DELETE() {
  try {
    return NextResponse.json(
      { error: 'Movimentações de estoque não podem ser excluídas por exigência de rastreabilidade e auditoria' },
      { status: 405 }
    );
  } catch {
    return NextResponse.json({ error: 'Método não permitido' }, { status: 405 });
  }
}
