import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_VIEW', auth.user);

    // Atualiza alertas de todos os produtos da organização para garantir precisão
    const products = Database.getProductsByOrganization(auth.org.id, { pageSize: 1000 }).products;
    for (const prod of products) {
      Database.updateProductStockAlerts(auth.org.id, prod.id);
    }

    const alerts = Database.getStockAlerts(auth.org.id);

    return NextResponse.json({ alerts, total: alerts.length });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar alertas' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
