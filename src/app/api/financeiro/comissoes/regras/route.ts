import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('COMMISSIONS_VIEW', auth.user);

    const rules = Database.getCommissionRules(auth.org.id);
    return NextResponse.json(rules);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao listar regras de comissão' }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('COMMISSIONS_MANAGE', auth.user);

    const body = await req.json();
    const created = Database.createCommissionRule(auth.org.id, body, auth.user.id);
    return NextResponse.json(created, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao configurar regra de comissão' }, { status: 400 });
  }
}
