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

    // Garante que o cenário da Dor 4 (Parafuso 8mm - João, Carlos, Marcos) esteja semeado
    Database.seedDor4DemoScenario(auth.org.id);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const userId = searchParams.get('userId') || undefined;
    const productId = searchParams.get('productId') || undefined;
    const tipo = searchParams.get('tipo') || undefined;
    const dateFrom = searchParams.get('dateFrom') || undefined;
    const dateTo = searchParams.get('dateTo') || undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 50;

    const data = Database.getRecentMovementsAudit(auth.org.id, {
      search,
      userId,
      productId,
      tipo,
      dateFrom,
      dateTo,
      limit,
    });

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar auditoria de movimentações' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
