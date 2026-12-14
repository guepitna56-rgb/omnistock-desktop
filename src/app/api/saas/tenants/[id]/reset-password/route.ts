import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const current = await getCurrentUserAndOrg();
    if (!current) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const isSuper = Boolean(current.user.is_super_admin || current.user.perfil === 'SUPER_ADMIN');
    if (!isSuper) {
      return NextResponse.json(
        { error: 'Acesso restrito ao Super Administrador da plataforma SaaS' },
        { status: 403 }
      );
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'ID da distribuidora inválido' }, { status: 400 });
    }

    const body = await req.json();
    const { new_password } = body;

    if (!new_password || typeof new_password !== 'string' || new_password.trim().length < 4) {
      return NextResponse.json(
        { error: 'A nova senha deve possuir no mínimo 4 caracteres' },
        { status: 400 }
      );
    }

    const result = Database.resetTenantAdminPassword(id, new_password.trim(), {
      id: current.user.id,
      nome: current.user.nome,
    });

    return NextResponse.json({
      success: true,
      message: 'Senha do administrador da distribuidora redefinida com sucesso!',
      user_email: result.user.email,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao redefinir senha do administrador' },
      { status: 400 }
    );
  }
}
