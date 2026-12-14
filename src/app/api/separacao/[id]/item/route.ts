import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('PICKING_EXECUTE', auth.user);

    const { id } = await params;
    const body = await req.json();

    if (!body.item_id) {
      return NextResponse.json({ error: 'Identificador do item é obrigatório' }, { status: 400 });
    }

    const item = Database.recordItemPicking(
      auth.org.id,
      id,
      body.item_id,
      {
        barcode_scanned: body.barcode_scanned,
        picked_quantity: Number(body.picked_quantity),
      },
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ item, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao registrar item de separação' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
