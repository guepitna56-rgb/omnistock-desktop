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

    assertPermission('INVENTORY_APPROVE', auth.user);

    const { id } = await params;
    const session = Database.approveInventorySession({
      organization_id: auth.org.id,
      session_id: id,
      user_id: auth.user.id,
      user_nome: auth.user.nome,
    });

    return NextResponse.json({
      success: true,
      message: 'Inventário aprovado e saldos de estoque ajustados com sucesso',
      session,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao aprovar inventário' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
