import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_RECEIVE', auth.user);

    const { id } = await context.params;
    const body = await req.json();

    const payment = Database.recordReceivablePayment(
      auth.org.id,
      {
        account_receivable_id: id,
        amount: body.amount,
        payment_method: body.payment_method,
        payment_date: body.payment_date,
        reference: body.reference,
        notes: body.notes,
        discount_amount: body.discount_amount,
        interest_amount: body.interest_amount,
        fine_amount: body.fine_amount,
        idempotency_key: body.idempotency_key || req.headers.get('x-idempotency-key') || undefined,
      },
      auth.user.id
    );

    return NextResponse.json(payment, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao registrar recebimento' }, { status: 400 });
  }
}
