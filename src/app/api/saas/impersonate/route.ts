import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getSession, setSessionCookie, getImpersonationInfo } from '@/lib/auth/session';
import { User } from '@/lib/db/types';

export async function GET() {
  try {
    const info = await getImpersonationInfo();
    return NextResponse.json({
      success: true,
      impersonating: Boolean(info?.is_impersonating),
      info,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao consultar status de impersonação' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    let superAdminUser: User | null = null;
    if (session.is_impersonating && session.original_user_id) {
      superAdminUser = Database.getUserById(session.original_user_id) || null;
    } else {
      const user = Database.getUserById(session.user_id);
      if (user && (user.is_super_admin || user.perfil === 'SUPER_ADMIN')) {
        superAdminUser = user;
      }
    }

    if (!superAdminUser) {
      return NextResponse.json(
        { error: 'Acesso restrito ao Super Administrador da plataforma SaaS' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const tenantId = body.tenant_id;

    if (!tenantId || typeof tenantId !== 'string') {
      return NextResponse.json(
        { error: 'O ID da distribuidora (tenant_id) é obrigatório' },
        { status: 400 }
      );
    }

    const result = Database.impersonateTenant(tenantId, superAdminUser);
    await setSessionCookie(result.session);

    return NextResponse.json({
      success: true,
      message: `Modo de Suporte Master ativado com sucesso para a empresa "${result.org.nome_fantasia || result.org.razao_social}"`,
      target_org: result.org,
      target_user: result.targetUser,
      redirect_url: '/dashboard',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao iniciar suporte master/impersonação' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    if (!session.is_impersonating || !session.original_user_id) {
      return NextResponse.json(
        { error: 'Não há sessão de impersonação ativa para encerrar' },
        { status: 400 }
      );
    }

    const restored = Database.stopImpersonation(session.original_user_id);
    await setSessionCookie(restored.session);

    return NextResponse.json({
      success: true,
      message: 'Sessão de suporte master encerrada. Retornado ao painel Super Admin.',
      redirect_url: '/admin',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao encerrar suporte master/impersonação' },
      { status: 500 }
    );
  }
}
