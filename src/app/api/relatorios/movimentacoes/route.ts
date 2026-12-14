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
    const product_id = searchParams.get('product_id') || undefined;
    const warehouse_id = searchParams.get('warehouse_id') || undefined;
    const location_id = searchParams.get('location_id') || undefined;
    const tipo = (searchParams.get('tipo') as any) || undefined;
    const user_id = searchParams.get('user_id') || undefined;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;

    // Exportação traz até 1000 registros
    const result = Database.getMovementsReport(auth.org.id, {
      product_id,
      warehouse_id,
      location_id,
      tipo,
      user_id,
      startDate,
      endDate,
      page: 1,
      pageSize: 1000,
    });

    return NextResponse.json({
      organization_name: auth.org.nome_fantasia || auth.org.razao_social,
      generated_at: new Date().toISOString(),
      total_items: result.total,
      data: result.movements,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao gerar relatório de movimentações' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
