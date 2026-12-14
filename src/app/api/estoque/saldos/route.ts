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

    const { searchParams } = new URL(req.url);
    const product_id = searchParams.get('product_id');
    const warehouse_id = searchParams.get('warehouse_id');
    const location_id = searchParams.get('location_id');

    if (product_id && warehouse_id && location_id) {
      const balance = Database.getStockBalance(auth.org.id, product_id, warehouse_id, location_id);
      return NextResponse.json({ 
        balance: balance ? balance.quantity : 0,
        available: balance ? (balance.available_quantity ?? balance.quantity) : 0,
        reserved: balance ? (balance.reserved_quantity ?? 0) : 0
      });
    }

    if (product_id && warehouse_id) {
      const allDetails = Database.getProductStockByWarehouses(auth.org.id, product_id);
      const whDetails = allDetails.filter((d: any) => d.warehouse_id === warehouse_id);
      const total = whDetails.reduce((sum: number, d: any) => sum + (d.quantity || 0), 0);
      const available = whDetails.reduce((sum: number, d: any) => sum + (d.available_quantity ?? d.quantity ?? 0), 0);
      const reserved = whDetails.reduce((sum: number, d: any) => sum + (d.reserved_quantity ?? 0), 0);
      return NextResponse.json({ total, available, reserved, details: whDetails });
    }

    if (product_id) {
      const details = Database.getProductStockByWarehouses(auth.org.id, product_id);
      const total = Database.getProductTotalStock(auth.org.id, product_id);
      const available = details.reduce((sum: number, d: any) => sum + (d.available_quantity ?? d.quantity ?? 0), 0);
      const reserved = details.reduce((sum: number, d: any) => sum + (d.reserved_quantity ?? 0), 0);
      return NextResponse.json({ total, available, reserved, details });
    }

    return NextResponse.json({ error: 'Parâmetros insuficientes' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar saldo' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
