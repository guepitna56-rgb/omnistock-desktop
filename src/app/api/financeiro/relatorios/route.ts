import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('REPORTS_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || 'vendas';
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;
    const customerId = searchParams.get('customerId') || undefined;
    const sellerId = searchParams.get('sellerId') || undefined;
    const supplierId = searchParams.get('supplierId') || undefined;
    const status = searchParams.get('status') || undefined;

    const filters = { startDate, endDate, customerId, sellerId, supplierId, status };

    if (type === 'vendas') {
      const data = Database.getFinancialSalesReport(auth.org.id, filters);
      return NextResponse.json(data);
    } else if (type === 'compras') {
      const data = Database.getPurchasesReport(auth.org.id, filters);
      return NextResponse.json(data);
    } else if (type === 'margens') {
      const data = Database.getMarginsReport(auth.org.id, filters);
      return NextResponse.json(data);
    } else if (type === 'clientes') {
      const data = Database.getCustomersFinancialReport(auth.org.id, filters);
      return NextResponse.json(data);
    } else if (type === 'vendedores') {
      const data = Database.getSellersPerformanceReport(auth.org.id, filters);
      return NextResponse.json(data);
    } else {
      return NextResponse.json({ error: 'Tipo de relatório inválido' }, { status: 400 });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao gerar relatório financeiro' }, { status: 400 });
  }
}
