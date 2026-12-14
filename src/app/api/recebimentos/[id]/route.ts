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

    assertPermission('RECEIPTS_VIEW', auth.user);
    const { id } = await params;

    const detail = Database.getPurchaseReceiptById(auth.org.id, id);
    if (!detail) {
      return NextResponse.json({ error: 'Documento de recebimento não encontrado' }, { status: 404 });
    }

    return NextResponse.json(detail);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar documento de recebimento' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
