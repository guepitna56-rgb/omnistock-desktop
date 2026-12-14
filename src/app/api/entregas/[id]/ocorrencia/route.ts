import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';
import { OccurrenceType } from '@/lib/db/types';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('DELIVERIES_OCCURRENCE', auth.user);
    const { id } = await context.params;
    const body = await req.json();

    if (!body.tipo || !body.descricao) {
      return NextResponse.json(
        { error: 'Tipo e Descrição da ocorrência são obrigatórios' },
        { status: 400 }
      );
    }

    const occurrence = Database.recordDeliveryOccurrence(
      auth.org.id,
      id,
      {
        tipo: body.tipo as OccurrenceType,
        descricao: body.descricao.trim(),
        foto_url: body.foto_url?.trim(),
        route_stop_id: body.route_stop_id,
      },
      auth.user.id
    );

    return NextResponse.json(occurrence, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao registrar ocorrência na entrega' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
