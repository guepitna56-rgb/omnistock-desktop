import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; prodSupId: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('SUPPLIERS_EDIT', auth.user);
    const { prodSupId } = await params;

    Database.deleteProductSupplier(auth.org.id, prodSupId, { id: auth.user.id, nome: auth.user.nome });

    return NextResponse.json({ success: true, message: 'Vínculo removido com sucesso' });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao remover vínculo de produto' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
