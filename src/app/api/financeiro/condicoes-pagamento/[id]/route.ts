import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_EDIT', auth.user);

    const { id } = await context.params;
    const body = await req.json();
    const updated = Database.updatePaymentTerm(auth.org.id, id, body, auth.user.id);
    return NextResponse.json(updated);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao atualizar condição de pagamento' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_EDIT', auth.user);

    const { id } = await context.params;
    const disabled = Database.disablePaymentTerm(auth.org.id, id, auth.user.id);
    return NextResponse.json(disabled);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao desativar condição de pagamento' }, { status: 400 });
  }
}
