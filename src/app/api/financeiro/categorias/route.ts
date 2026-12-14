import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_VIEW', auth.user);

    const categories = Database.getFinancialCategories(auth.org.id);
    return NextResponse.json(categories);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao listar categorias financeiras' }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_CREATE', auth.user);

    const body = await req.json();
    const created = Database.createFinancialCategory(auth.org.id, body, auth.user.id);
    return NextResponse.json(created, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao criar categoria financeira' }, { status: 400 });
  }
}
