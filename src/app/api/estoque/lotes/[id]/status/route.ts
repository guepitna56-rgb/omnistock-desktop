import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_ADJUST', auth.user);

    const { id } = await params;
    const body = await req.json();
    const { status } = body;

    if (!status || !['ATIVO', 'QUARENTENA', 'VENCIDO', 'ESGOTADO'].includes(status)) {
      return NextResponse.json({ error: 'Status de lote inválido' }, { status: 400 });
    }

    const updated = Database.updateBatchStatus(auth.org.id, id, status);
    return NextResponse.json({ success: true, batch: updated });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar status do lote' },
      { status: 400 }
    );
  }
}
