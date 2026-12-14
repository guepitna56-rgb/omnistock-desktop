import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('DELIVERIES_RESCHEDULE', auth.user);
    const { id } = await context.params;
    const body = await req.json();

    if (!body.nova_data) {
      return NextResponse.json({ error: 'nova_data é obrigatória' }, { status: 400 });
    }

    const delivery = Database.rescheduleDelivery(
      auth.org.id,
      id,
      body.nova_data,
      body.motivo,
      auth.user.id
    );

    return NextResponse.json(delivery);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao reagendar entrega' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
