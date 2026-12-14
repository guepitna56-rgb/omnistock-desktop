import { NextResponse } from 'next/server';
import { assertPermission } from '@/lib/auth/session';
import { Database } from '@/lib/db/database';

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    // Se estiver desativando, verifica USERS_DISABLE, senão USERS_EDIT
    const requiredPermission = body.status === 'INATIVO' ? 'USERS_DISABLE' : 'USERS_EDIT';
    const { user: author, org } = await assertPermission(requiredPermission);

    // Assegura que o usuário pertence à mesma organização
    const targetUser = Database.getUserById(id);
    if (!targetUser || targetUser.organization_id !== org.id) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
    }

    const updated = Database.updateUser(
      id,
      {
        nome: body.nome?.trim(),
        telefone: body.telefone?.trim(),
        cargo: body.cargo?.trim(),
        perfil: body.perfil,
        status: body.status,
        ...(body.senha ? { password_hash: body.senha } : {}),
      },
      { id: author.id, nome: author.nome }
    );

    return NextResponse.json({ success: true, user: updated });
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
    const { user: author, org } = await assertPermission('USERS_DISABLE');

    const targetUser = Database.getUserById(id);
    if (!targetUser || targetUser.organization_id !== org.id) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
    }

    Database.deleteUser(id, { id: author.id, nome: author.nome });
    return NextResponse.json({ success: true, message: 'Usuário removido com sucesso' });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado')
      ? 401
      : error.message.includes('Permissão negada')
      ? 403
      : 400;
    return NextResponse.json({ error: error.message }, { status });
  }
}
