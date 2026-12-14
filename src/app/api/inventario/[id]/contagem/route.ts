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

    assertPermission('INVENTORY_COUNT', auth.user);

    const { id } = await params;
    const body = await req.json();

    if (!body.item_id) {
      return NextResponse.json({ error: 'ID do item é obrigatório' }, { status: 400 });
    }

    const quantidade = Number(body.quantidade_contada);
    if (isNaN(quantidade) || quantidade < 0) {
      return NextResponse.json({ error: 'Quantidade contada inválida' }, { status: 400 });
    }

    const item = Database.recordInventoryCount({
      organization_id: auth.org.id,
      session_id: id,
      item_id: body.item_id,
      quantidade_contada: quantidade,
      user_id: auth.user.id,
      user_nome: auth.user.nome,
    });

    return NextResponse.json({ success: true, item });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao registrar contagem' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
