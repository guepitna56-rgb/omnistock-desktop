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

    assertPermission('INVENTORY_CANCEL', auth.user);

    const { id } = await params;
    const session = Database.cancelInventorySession({
      organization_id: auth.org.id,
      session_id: id,
      user_id: auth.user.id,
      user_nome: auth.user.nome,
    });

    return NextResponse.json({
      success: true,
      message: 'Sessão de inventário cancelada sem alterações de saldo',
      session,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao cancelar inventário' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
