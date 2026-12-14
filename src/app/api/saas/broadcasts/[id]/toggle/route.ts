import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';
import { User, Organization } from '@/lib/db/types';

async function checkSuperAdmin(): Promise<
  | { success: false; error: string; status: number }
  | { success: true; current: { user: User; org: Organization } }
> {
  const current = await getCurrentUserAndOrg();
  if (!current) {
    return { success: false, error: 'Não autenticado', status: 401 };
  }
  const isSuper = Boolean(current.user.is_super_admin || current.user.perfil === 'SUPER_ADMIN');
  if (!isSuper) {
    return { success: false, error: 'Acesso restrito ao Super Administrador da plataforma SaaS', status: 403 };
  }
  return { success: true, current };
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await checkSuperAdmin();
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    const body = await req.json();

    if (body.is_active === undefined) {
      return NextResponse.json(
        { error: 'O status is_active (boolean) é obrigatório' },
        { status: 400 }
      );
    }

    const broadcast = Database.toggleSaaSBroadcast(
      id,
      Boolean(body.is_active),
      auth.current.user
    );

    return NextResponse.json({
      success: true,
      broadcast,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao alternar status do comunicado' },
      { status: 500 }
    );
  }
}
