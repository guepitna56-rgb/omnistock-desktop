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

    assertPermission('PICKING_ASSIGN', auth.user);

    const { id } = await params;
    const body = await req.json();

    if (!body.assigned_to_user_id) {
      return NextResponse.json({ error: 'Operador não informado' }, { status: 400 });
    }

    const task = Database.assignPickingTask(
      auth.org.id,
      id,
      body.assigned_to_user_id,
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ task, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atribuir operador de separação' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
