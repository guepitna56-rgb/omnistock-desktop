import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_VIEW', auth.user);

    const resolvedParams = await params;
    const productId = resolvedParams.id;

    const breakdown = Database.getProductLocationBreakdown(auth.org.id, productId);
    if (!breakdown) {
      return NextResponse.json({ error: 'Produto não encontrado' }, { status: 404 });
    }

    return NextResponse.json({ product: breakdown });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar locais do produto' },
      { status: 500 }
    );
  }
}
