import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_VIEW', auth.user);

    const { id } = await context.params;
    const item = Database.getExpenseById(auth.org.id, id);
    if (!item) return NextResponse.json({ error: 'Despesa não encontrada' }, { status: 404 });

    return NextResponse.json(item);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao consultar despesa' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_CANCEL', auth.user);

    const { id } = await context.params;
    const cancelled = Database.cancelExpense(auth.org.id, id, 'Cancelada pelo usuário', auth.user.id);
    return NextResponse.json(cancelled);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao cancelar despesa' }, { status: 400 });
  }
}
