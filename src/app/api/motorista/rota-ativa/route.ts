import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('ROUTES_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    // Pode passar driverId na query se for gestor/expedição simulando ou consultando,
    // ou usa auth.user.id como fallback para o motorista logado
    const driverId = searchParams.get('driverId') || auth.user.id;

    const activeRoute = Database.getDriverActiveRoute(auth.org.id, driverId);
    return NextResponse.json(activeRoute || null);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao buscar rota ativa do motorista' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
