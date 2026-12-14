import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_VIEW', auth.user);

    const { id: productId } = await context.params;

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId') || undefined;
    const tipo = searchParams.get('tipo') || undefined;
    const dateFrom = searchParams.get('dateFrom') || undefined;
    const dateTo = searchParams.get('dateTo') || undefined;

    const data = Database.getStockMovementTimeline(auth.org.id, productId, {
      userId,
      tipo,
      dateFrom,
      dateTo,
    });

    if (!data.product) {
      return NextResponse.json({ error: 'Produto não encontrado' }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar linha do tempo do produto' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
