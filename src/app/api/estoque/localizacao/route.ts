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
    const category_filter = (searchParams.get('category_filter') as any) || undefined;
    const sort = searchParams.get('sort') || undefined;

    const data = Database.getAllProductsLocationBreakdown(auth.org.id, {
      search,
      warehouse_id,
      category_filter,
      sort,
    });

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar rastreamento físico de estoque' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
