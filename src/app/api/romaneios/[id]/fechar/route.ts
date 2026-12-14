import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('MANIFESTS_EDIT', auth.user);
    const { id } = await context.params;

    const manifest = Database.closeManifest(auth.org.id, id, auth.user.id);
    return NextResponse.json(manifest);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao fechar romaneio' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
