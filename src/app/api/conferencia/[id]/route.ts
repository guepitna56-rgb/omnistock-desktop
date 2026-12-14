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

    assertPermission('CHECKING_VIEW', auth.user);

    const { id } = await params;
    const task = Database.getCheckingTaskById(auth.org.id, id);

    if (!task) {
      return NextResponse.json({ error: 'Tarefa de conferência não encontrada' }, { status: 404 });
    }

    return NextResponse.json(task);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar detalhes da tarefa de conferência' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
