import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || undefined;
    const customerId = searchParams.get('customerId') || undefined;
    const salesOrderId = searchParams.get('salesOrderId') || undefined;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;

    const list = Database.getAccountsReceivable(auth.org.id, {
      status,
      customerId,
      salesOrderId,
      startDate,
      endDate,
    });
    return NextResponse.json(list);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao consultar contas a receber' }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_CREATE', auth.user);

    const body = await req.json();
    const created = Database.createAccountReceivable(auth.org.id, body, auth.user.id);
    return NextResponse.json(created, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao criar conta a receber' }, { status: 400 });
  }
}
