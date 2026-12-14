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

    if (!body.item_id || !body.reason) {
      return NextResponse.json(
        { error: 'Item e motivo da divergência são obrigatórios' },
        { status: 400 }
      );
    }

    const discrepancy = Database.recordPickingDiscrepancy(
      auth.org.id,
      id,
      {
        item_id: body.item_id,
        reported_quantity: Number(body.reported_quantity) || 0,
        reason: body.reason,
        notes: body.notes,
      },
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ discrepancy, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao registrar divergência de separação' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
