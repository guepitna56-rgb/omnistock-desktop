import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('DELIVERIES_VIEW', auth.user);
    const { id } = await context.params;

    const delivery = Database.getDeliveryById(auth.org.id, id);
    if (!delivery) {
      return NextResponse.json({ error: 'Entrega não encontrada' }, { status: 404 });
    }

    return NextResponse.json(delivery);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao buscar entrega' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
