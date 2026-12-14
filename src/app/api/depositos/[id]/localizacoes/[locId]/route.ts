import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; locId: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('LOCATION_EDIT', auth.user);

    const { locId } = await params;
    const body = await req.json();

    const updated = Database.updateLocation(
      auth.org.id,
      locId,
      {
        codigo: body.codigo?.trim(),
        nome: body.nome?.trim(),
        tipo: body.tipo,
        descricao: body.descricao?.trim(),
        status: body.status,
      },
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ location: updated });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao atualizar localização' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; locId: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('LOCATION_DISABLE', auth.user);

    const { locId } = await params;
    Database.deleteLocation(auth.org.id, locId, { id: auth.user.id, nome: auth.user.nome });

    return NextResponse.json({ success: true, message: 'Localização excluída com sucesso' });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao excluir localização' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
