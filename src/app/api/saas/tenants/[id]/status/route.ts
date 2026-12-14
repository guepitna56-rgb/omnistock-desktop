import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';
import { SubscriptionStatus } from '@/lib/db/types';

async function checkSuperAdmin() {
  const current = await getCurrentUserAndOrg();
  if (!current) {
    return { error: 'Não autenticado', status: 401 };
  }
  const isSuper = Boolean(current.user.is_super_admin || current.user.perfil === 'SUPER_ADMIN');
  if (!isSuper) {
    return { error: 'Acesso restrito ao Super Administrador da plataforma SaaS', status: 403 };
  }
  return { current };
}

const VALID_STATUSES: SubscriptionStatus[] = ['ATIVO', 'TRIAL', 'SUSPENSO', 'BLOQUEADO', 'CANCELADO'];

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await checkSuperAdmin();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    const body = await req.json();

    const status = body.status as SubscriptionStatus;
    if (!status || !VALID_STATUSES.includes(status)) {
      return NextResponse.json({
        error: `Status de assinatura inválido. Valores válidos: ${VALID_STATUSES.join(', ')}`,
      }, { status: 400 });
    }

    const updated = Database.updateTenantStatus(id, status);
    const enriched = Database.getTenantById(id);

    return NextResponse.json({
      success: true,
      message: `Status da assinatura alterado para ${status} com sucesso`,
      tenant: enriched || updated,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao alterar status da assinatura' }, { status: 400 });
  }
}
