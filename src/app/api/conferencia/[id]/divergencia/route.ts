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

    const { id } = await params;
    const body = await req.json();

    // Se for ação de resolução (aceitar/rejeitar): exige permissão CHECKING_DISCREPANCY_APPROVE
    if (body.discrepancy_id && body.action) {
      assertPermission('CHECKING_DISCREPANCY_APPROVE', auth.user);

      const resolved = Database.resolveCheckingDiscrepancy(
        auth.org.id,
        id,
        body.discrepancy_id,
        {
          action: body.action,
          notes: body.notes,
        },
        { id: auth.user.id, nome: auth.user.nome }
      );

      return NextResponse.json({ discrepancy: resolved, success: true });
    }

    // Se for apontamento de divergência: exige CHECKING_EXECUTE
    assertPermission('CHECKING_EXECUTE', auth.user);

    if (!body.item_id || !body.reason) {
      return NextResponse.json(
        { error: 'Item e motivo da divergência são obrigatórios' },
        { status: 400 }
      );
    }

    const discrepancy = Database.recordCheckingDiscrepancy(
      auth.org.id,
      id,
      {
        item_id: body.item_id,
        expected_quantity: Number(body.expected_quantity) || 0,
        found_quantity: Number(body.found_quantity) || 0,
        reason: body.reason,
        notes: body.notes,
      },
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ discrepancy, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao processar divergência de conferência' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
