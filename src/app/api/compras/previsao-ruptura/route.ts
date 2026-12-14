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

    // Garante que os cenários demonstrativos da Dor 5 estejam semeados:
    // 1. Fita Adesiva: 6 dias de cobertura ("Você provavelmente ficará sem este produto em 6 dias.")
    // 2. Chave Inglesa: 74 dias de cobertura ("Você tem estoque para aproximadamente 74 dias.")
    Database.seedDor5DemoScenario(auth.org.id);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const nivel_risco = (searchParams.get('nivel_risco') as any) || undefined;
    const categoria_id = searchParams.get('categoria_id') || undefined;
    const fornecedor_id = searchParams.get('fornecedor_id') || undefined;

    const data = Database.getStockForecastData(auth.org.id, {
      search,
      nivel_risco,
      categoria_id,
      fornecedor_id,
    });

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar previsão de ruptura de estoque' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
