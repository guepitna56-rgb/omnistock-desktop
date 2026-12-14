import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_VIEW', auth.user);

    const terms = Database.getPaymentTerms(auth.org.id);
    return NextResponse.json(terms);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao listar condições de pagamento' }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_CREATE', auth.user);

    const body = await req.json();
    const term = Database.createPaymentTerm(auth.org.id, body, auth.user.id);
    return NextResponse.json(term, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao criar condição de pagamento' }, { status: 400 });
  }
}
