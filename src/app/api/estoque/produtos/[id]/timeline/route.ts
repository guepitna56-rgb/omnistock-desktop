import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_VIEW', auth.user);

    const { id } = await params;
    const timeline = Database.getProductMovementTimeline(auth.org.id, id);

    if (!timeline) {
      return NextResponse.json({ error: 'Produto não encontrado' }, { status: 404 });
    }

    return NextResponse.json(timeline);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar linha do tempo do produto' },
      { status: 500 }
    );
  }
}
