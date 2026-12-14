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

    assertPermission('MANIFESTS_EDIT', auth.user);
    const { id } = await context.params;
    const body = await req.json();

    if (!body.order_ids || !Array.isArray(body.order_ids)) {
      return NextResponse.json({ error: 'order_ids inválido' }, { status: 400 });
    }

    const manifest = Database.addOrdersToManifest(auth.org.id, id, body.order_ids, auth.user.id);
    return NextResponse.json(manifest);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao adicionar pedidos ao romaneio' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('MANIFESTS_EDIT', auth.user);
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get('order_id');

    if (!orderId) {
      return NextResponse.json({ error: 'order_id é obrigatório' }, { status: 400 });
    }

    const manifest = Database.removeOrderFromManifest(auth.org.id, id, orderId, auth.user.id);
    return NextResponse.json(manifest);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao remover pedido do romaneio' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
