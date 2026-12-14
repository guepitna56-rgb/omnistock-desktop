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

    const transfers = Database.getTransfersByOrganization(auth.org.id);

    // Enriquecer com nomes
    const enriched = transfers.map((t) => {
      const prod = Database.getProductById(auth.org.id, t.product_id);
      const origWh = Database.getWarehouseById(auth.org.id, t.origin_warehouse_id);
      const destWh = Database.getWarehouseById(auth.org.id, t.destination_warehouse_id);
      const origLoc = Database.getLocationById(auth.org.id, t.origin_location_id);
      const destLoc = Database.getLocationById(auth.org.id, t.destination_location_id);

      return {
        ...t,
        produto_nome: prod?.nome || 'Produto',
        produto_sku: prod?.sku || '---',
        origem_deposito_nome: origWh?.nome || '---',
        destino_deposito_nome: destWh?.nome || '---',
        origem_localizacao_codigo: origLoc?.codigo || '---',
        destino_localizacao_codigo: destLoc?.codigo || '---',
      };
    });

    return NextResponse.json({ transfers: enriched });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar transferências' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_TRANSFER', auth.user);

    const body = await req.json();
    const isInterWarehouse = body.tipo_transferencia === 'ENTRE_DEPOSITOS';

    if (!body.product_id) {
      return NextResponse.json({ error: 'O produto é obrigatório' }, { status: 400 });
    }
    const quantidade = Number(body.quantidade);
    if (isNaN(quantidade) || quantidade <= 0) {
      return NextResponse.json({ error: 'A quantidade para transferência deve ser maior que zero' }, { status: 400 });
    }

    if (isInterWarehouse) {
      // Transferência entre depósitos distintos
      if (!body.origin_warehouse_id || !body.destination_warehouse_id) {
        return NextResponse.json({ error: 'Depósitos de origem e destino são obrigatórios' }, { status: 400 });
      }
      if (!body.origin_location_id || !body.destination_location_id) {
        return NextResponse.json({ error: 'Localizações de origem e destino são obrigatórias' }, { status: 400 });
      }

      const transfer = Database.createStockTransfer({
        organization_id: auth.org.id,
        origin_warehouse_id: body.origin_warehouse_id,
        destination_warehouse_id: body.destination_warehouse_id,
        origin_location_id: body.origin_location_id,
        destination_location_id: body.destination_location_id,
        product_id: body.product_id,
        quantidade,
        motivo: body.motivo?.trim() || 'Transferência entre depósitos',
        observacao: body.observacao?.trim(),
        user_id: auth.user.id,
        user_nome: auth.user.nome,
      });

      return NextResponse.json({ success: true, transfer }, { status: 201 });
    } else {
      // Transferência interna no mesmo depósito
      if (!body.warehouse_id) {
        return NextResponse.json({ error: 'O depósito é obrigatório' }, { status: 400 });
      }
      if (!body.origin_location_id || !body.destination_location_id) {
        return NextResponse.json({ error: 'Localizações de origem e destino são obrigatórias' }, { status: 400 });
      }

      const result = Database.transferInternal({
        organization_id: auth.org.id,
        product_id: body.product_id,
        warehouse_id: body.warehouse_id,
        origin_location_id: body.origin_location_id,
        destination_location_id: body.destination_location_id,
        quantidade,
        motivo: body.motivo?.trim() || 'Transferência interna entre localizações',
        observacao: body.observacao?.trim(),
        user_id: auth.user.id,
        user_nome: auth.user.nome,
      });

      return NextResponse.json({ success: true, result }, { status: 201 });
    }
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao realizar transferência' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
