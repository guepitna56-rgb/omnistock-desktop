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
    const supplierId = searchParams.get('supplierId') || undefined;
    const purchaseOrderId = searchParams.get('purchaseOrderId') || undefined;
    const costCenterId = searchParams.get('costCenterId') || undefined;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;

    const list = Database.getAccountsPayable(auth.org.id, {
      status,
      supplierId,
      purchaseOrderId,
      costCenterId,
      startDate,
      endDate,
    });
    return NextResponse.json(list);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao consultar contas a pagar' }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_CREATE', auth.user);

    const body = await req.json();
    const created = Database.createAccountPayable(auth.org.id, body, auth.user.id);
    return NextResponse.json(created, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao criar conta a pagar' }, { status: 400 });
  }
}
