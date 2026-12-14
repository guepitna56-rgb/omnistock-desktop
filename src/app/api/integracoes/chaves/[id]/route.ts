import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('COMPANY_EDIT', auth.user);

    const { id } = await params;
    const ok = Database.deleteIntegrationApiKey(auth.org.id, id);

    if (!ok) {
      return NextResponse.json({ error: 'Chave não encontrada' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Chave revogada com sucesso' });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao excluir chave de integração' },
      { status: 400 }
    );
  }
}
