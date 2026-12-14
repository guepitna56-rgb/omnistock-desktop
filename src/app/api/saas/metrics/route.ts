import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
  'Pragma': 'no-cache',
  'Expires': '0',
  'Surrogate-Control': 'no-store',
};

async function checkSuperAdmin() {
  const current = await getCurrentUserAndOrg();
  if (!current) {
    return { error: 'Não autenticado', status: 401 };
  }
  const isSuper = Boolean(current.user.is_super_admin || current.user.perfil === 'SUPER_ADMIN');
  if (!isSuper) {
    return { error: 'Acesso restrito ao Super Administrador da plataforma SaaS', status: 403 };
  }
  return { current };
}

export async function GET() {
  try {
    const auth = await checkSuperAdmin();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status, headers: NO_CACHE_HEADERS });
    }

    const metrics = Database.getSaaSMetrics();
    return NextResponse.json({ success: true, metrics }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao calcular métricas do SaaS' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}
