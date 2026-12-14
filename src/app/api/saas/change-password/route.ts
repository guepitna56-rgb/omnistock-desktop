import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';

export async function POST(req: Request) {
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

    const body = await req.json();
    const { current_password, new_password } = body;

    if (!new_password || new_password.trim().length < 4) {
      return NextResponse.json(
        { error: 'A nova senha deve possuir no mínimo 4 caracteres' },
        { status: 400 }
      );
    }

    Database.changeSuperAdminPassword(new_password.trim(), current_password, current.user.id);

    return NextResponse.json({
      success: true,
      message: 'Senha do Super Administrador atualizada com sucesso!',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao alterar senha do Super Administrador' },
      { status: 400 }
    );
  }
}
