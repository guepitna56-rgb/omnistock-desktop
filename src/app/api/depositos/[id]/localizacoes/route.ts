import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('LOCATION_VIEW', auth.user);

    const { id } = await params;
    const locations = Database.getLocationsByWarehouse(auth.org.id, id);

    return NextResponse.json({ locations });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar localizações' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('LOCATION_CREATE', auth.user);

    const { id } = await params;
    const body = await req.json();

    if (!body.codigo || !body.codigo.trim()) {
      return NextResponse.json({ error: 'O código da localização é obrigatório (ex: A-01-01)' }, { status: 400 });
    }

    const location = Database.createLocation(
      {
        organization_id: auth.org.id,
        warehouse_id: id,
        codigo: body.codigo.trim(),
        nome: body.nome?.trim() || body.codigo.trim(),
        tipo: body.tipo || 'armazenagem',
        descricao: body.descricao?.trim(),
        status: body.status || 'ATIVO',
      },
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ location }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao criar localização' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
