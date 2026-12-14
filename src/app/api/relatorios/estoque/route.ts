import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const warehouse_id = searchParams.get('warehouse_id') || undefined;
    const categoria_id = searchParams.get('categoria_id') || undefined;
    const status_estoque = (searchParams.get('status_estoque') as any) || undefined;

    const report = Database.getStockReport(auth.org.id, {
      search,
      warehouse_id,
      categoria_id,
      status_estoque,
    });

    return NextResponse.json({
      organization_name: auth.org.nome_fantasia || auth.org.razao_social,
      generated_at: new Date().toISOString(),
      total_items: report.length,
      data: report,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao gerar relatório de estoque' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
