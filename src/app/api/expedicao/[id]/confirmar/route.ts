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

    assertPermission('SHIPPING_CONFIRM', auth.user);

    const { id } = await params;
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      // body opcional
    }

    const shipment = Database.confirmShipment(
      auth.org.id,
      id,
      {
        carrier_name: body.carrier_name,
        tracking_code: body.tracking_code,
        packages_count: body.packages_count,
        total_weight_kg: body.total_weight_kg,
        notes: body.notes,
        idempotency_key: body.idempotency_key,
      },
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ shipment, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao confirmar expedição e saída de estoque' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
