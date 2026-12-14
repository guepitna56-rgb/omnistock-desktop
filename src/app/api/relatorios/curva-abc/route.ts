import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET() {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('REPORTS_VIEW', auth.user);

    const data = Database.getABCAnalysis(auth.org.id);
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao calcular Curva ABC' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
