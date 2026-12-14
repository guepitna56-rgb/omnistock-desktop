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
    const status = searchParams.get('status') || undefined;
    const sort = searchParams.get('sort') || undefined;

    const data = Database.getStockReliabilityData(auth.org.id, {
      search,
      status,
      sort,
    });

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar dados de confiabilidade do estoque' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
