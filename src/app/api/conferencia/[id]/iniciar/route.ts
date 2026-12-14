import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('CHECKING_START', auth.user);

    const { id } = await params;
    const task = Database.startCheckingTask(
      auth.org.id,
      id,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ task, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao iniciar tarefa de conferência' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
