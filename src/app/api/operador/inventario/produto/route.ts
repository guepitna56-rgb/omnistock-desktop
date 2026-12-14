import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const busca = searchParams.get('busca') || searchParams.get('code') || searchParams.get('q');
    const warehouseId = searchParams.get('warehouse_id') || undefined;

    if (!busca || !busca.trim()) {
      return NextResponse.json({ error: 'Parâmetro de busca não informado' }, { status: 400 });
    }

    const data = Database.getProductForMobileCount(auth.org.id, busca.trim(), warehouseId);
    if (!data) {
      return NextResponse.json(
        { error: `Nenhum produto encontrado para "${busca.trim()}"` }, 
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, ...data });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar produto para inventário' },
      { status: 500 }
    );
  }
}
