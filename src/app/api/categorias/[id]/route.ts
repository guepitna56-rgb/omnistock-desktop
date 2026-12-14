import { NextResponse } from 'next/server';
import { assertPermission } from '@/lib/auth/session';
import { Database } from '@/lib/db/database';

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { user, org } = await assertPermission('CATEGORIES_EDIT');
    const body = await req.json();

    const nome = (body.nome || body.name)?.trim();
    const descricao = body.descricao !== undefined 
      ? body.descricao.trim() 
      : (body.description !== undefined ? body.description.trim() : undefined);
    const statusVal = body.status !== undefined 
      ? body.status 
      : (body.active !== undefined ? (body.active ? 'ATIVO' : 'INATIVO') : undefined);

    const updated = Database.updateCategory(
      org.id,
      id,
      {
        nome,
        descricao,
        status: statusVal,
      },
      { id: user.id, nome: user.nome }
    );

    return NextResponse.json({
      success: true,
      category: {
        ...updated,
        name: updated.nome,
        description: updated.descricao || '',
        active: updated.status === 'ATIVO',
      },
    });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado')
      ? 401
      : error.message.includes('Permissão negada')
      ? 403
      : 400;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { user, org } = await assertPermission('CATEGORIES_DELETE');

    Database.deleteCategory(org.id, id, { id: user.id, nome: user.nome });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado')
      ? 401
      : error.message.includes('Permissão negada')
      ? 403
      : 400;
    return NextResponse.json({ error: error.message }, { status });
  }
}
