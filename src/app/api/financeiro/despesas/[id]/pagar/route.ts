import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_PAY', auth.user);

    const { id } = await context.params;
    const body = await req.json();

    const expense = Database.payExpense(
      auth.org.id,
      id,
      body.payment_method || 'DINHEIRO',
      body.payment_date || new Date().toISOString().substring(0, 10),
      auth.user.id
    );

    return NextResponse.json(expense);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao liquidar despesa' }, { status: 400 });
  }
}
