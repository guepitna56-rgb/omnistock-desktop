import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('INVENTORY_VIEW', auth.user);

    const sessions = Database.getInventorySessionsByOrganization(auth.org.id);

    // Enriquecer com nomes
    const enriched = sessions.map((s) => {
      const wh = Database.getWarehouseById(auth.org.id, s.warehouse_id);
      const items = Database.getInventoryItems(auth.org.id, s.id);
      const totalItens = items.length;
      const itensContados = items.filter((i) => i.status_contagem === 'CONTADO').length;
      const itensDivergentes = items.filter((i) => i.diferenca !== undefined && i.diferenca !== 0).length;

      return {
        ...s,
        deposito_nome: wh?.nome || '---',
        totalItens,
        itensContados,
        itensDivergentes,
      };
    });

    return NextResponse.json({ sessions: enriched });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao listar inventários' },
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

    assertPermission('INVENTORY_CREATE', auth.user);

    const body = await req.json();

    if (!body.nome || !body.nome.trim()) {
      return NextResponse.json({ error: 'O nome da sessão de inventário é obrigatório' }, { status: 400 });
    }
    if (!body.warehouse_id) {
      return NextResponse.json({ error: 'O depósito a ser inventariado é obrigatório' }, { status: 400 });
    }

    const result = Database.createInventorySession({
      organization_id: auth.org.id,
      nome: body.nome.trim(),
      warehouse_id: body.warehouse_id,
      location_id: body.location_id || undefined,
      categoria_id: body.categoria_id || undefined,
      tipo: body.tipo === 'PARCIAL' ? 'PARCIAL' : 'COMPLETO',
      responsavel_id: auth.user.id,
      responsavel_nome: auth.user.nome,
      observacao: body.observacao?.trim(),
    });

    return NextResponse.json({
      success: true,
      session: result.session,
      itemsCount: result.itemsCount,
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao criar sessão de inventário' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
