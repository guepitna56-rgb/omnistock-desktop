import { NextResponse } from 'next/server';
import { assertPermission, getImpersonationInfo } from '@/lib/auth/session';
import { Database } from '@/lib/db/database';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
  'Pragma': 'no-cache',
  'Expires': '0',
  'Surrogate-Control': 'no-store',
};

export async function GET() {
  try {
    const { user, org } = await assertPermission('DASHBOARD_VIEW');
    const impInfo = await getImpersonationInfo();

    // Super Admin sem suporte master ativo pertence exclusivamente ao console SaaS (/admin)
    if (user.is_super_admin && !impInfo?.is_impersonating) {
      return NextResponse.json(
        { 
          error: 'Super Administrador deve acessar o console global SaaS (/admin). Para visualizar o painel desta distribuidora, inicie uma sessão de Suporte Master.',
          redirect_url: '/admin'
        }, 
        { status: 403, headers: NO_CACHE_HEADERS }
      );
    }

    const summary = Database.getDashboardSummary(org.id);

    return NextResponse.json(summary, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado') ? 401 : 403;
    return NextResponse.json({ error: error.message }, { status, headers: NO_CACHE_HEADERS });
  }
}
