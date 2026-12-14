import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('WAREHOUSE_VIEW', auth.user);

    const warehouses = Database.getWarehousesByOrganization(auth.org.id);

    // Enriquecer com contagem de localizações
    const allLocations = Database.getAllLocationsByOrganization(auth.org.id);
    const enriched = warehouses.map((wh) => {
      const locationsCount = allLocations.filter((l) => l.warehouse_id === wh.id).length;
      return {
        ...wh,
        locationsCount,
      };
    });

    return NextResponse.json({ warehouses: enriched });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar depósitos' },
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

    assertPermission('WAREHOUSE_CREATE', auth.user);

    const body = await req.json();
    if (!body.nome || !body.nome.trim()) {
      return NextResponse.json({ error: 'O nome do depósito é obrigatório' }, { status: 400 });
    }
    if (!body.codigo || !body.codigo.trim()) {
      return NextResponse.json({ error: 'O código do depósito é obrigatório' }, { status: 400 });
    }

    const warehouse = Database.createWarehouse(
      {
        organization_id: auth.org.id,
        nome: body.nome.trim(),
        codigo: body.codigo.trim(),
        descricao: body.descricao?.trim(),
        endereco: body.endereco?.trim(),
        responsavel: body.responsavel?.trim(),
        status: body.status || 'ATIVO',
      },
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ warehouse }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao criar depósito' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
