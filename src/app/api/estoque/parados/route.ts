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

    // Garante que o cenário de capital parado esteja semeado
    Database.seedDor6DemoScenario(auth.org.id);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const velocidade = (searchParams.get('velocidade') as any) || undefined;
    const apenas_parados = searchParams.get('apenas_parados') === 'true';
    const categoria_id = searchParams.get('categoria_id') || undefined;

    const data = Database.getStagnantStockAnalysis(auth.org.id, {
      search,
      velocidade,
      apenas_parados,
      categoria_id,
    });

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar análise de capital parado' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
