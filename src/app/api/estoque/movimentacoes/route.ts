import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_HISTORY_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const product_id = searchParams.get('product_id') || undefined;
    const warehouse_id = searchParams.get('warehouse_id') || undefined;
    const location_id = searchParams.get('location_id') || undefined;
    const tipo = (searchParams.get('tipo') as any) || undefined;
    const user_id = searchParams.get('user_id') || undefined;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;
    const page = searchParams.get('page') ? Number(searchParams.get('page')) : 1;
    const pageSize = searchParams.get('pageSize') ? Number(searchParams.get('pageSize')) : 15;

    const result = Database.getMovementsReport(auth.org.id, {
      search,
      product_id,
      warehouse_id,
      location_id,
      tipo,
      user_id,
      startDate,
      endDate,
      page,
      pageSize,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar histórico de movimentações' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
