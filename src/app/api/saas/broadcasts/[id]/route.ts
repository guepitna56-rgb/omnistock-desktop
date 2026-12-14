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

export async function PUT(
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

    const broadcast = Database.updateSaaSBroadcast(id, body, auth.current.user);

    return NextResponse.json({
      success: true,
      broadcast,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao atualizar comunicado' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await checkSuperAdmin();
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    Database.deleteSaaSBroadcast(id, auth.current.user);

    return NextResponse.json({
      success: true,
      message: 'Comunicado excluído com sucesso',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao remover comunicado' },
      { status: 500 }
    );
  }
}
