import { NextResponse } from 'next/server';
import { getCurrentUserAndOrg } from '@/lib/auth/session';
import { getRolePermissions } from '@/lib/auth/permissions';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
  'Pragma': 'no-cache',
  'Expires': '0',
  'Surrogate-Control': 'no-store',
};

export async function GET() {
  try {
    const current = await getCurrentUserAndOrg();
    if (!current) {
      return NextResponse.json({ authenticated: false }, { status: 401, headers: NO_CACHE_HEADERS });
    }

    const { user, org } = current;
    const permissions = getRolePermissions(user.perfil);

    let subscriptionStatus = org?.subscription_status || 'ATIVO';
    let trialInfo: { is_trial: boolean; ends_at: string; days_left: number } | null = null;

    const ALL_MODULES = [
      'cadastros',
      'estoque',
      'compras',
      'vendas',
      'wms',
      'logistica',
      'financeiro',
      'relatorios',
    ] as const;

    if (subscriptionStatus === 'TRIAL') {
      const now = new Date();
      // Se não tiver trial_ends_at registrado, calcula 14 dias a partir da criação ou de agora
      let trialEndsAt = org?.trial_ends_at;
      if (!trialEndsAt) {
        const baseDate = org?.created_at ? new Date(org.created_at) : now;
        trialEndsAt = new Date(baseDate.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString();
        try {
          const { Database } = await import('@/lib/db/database');
          Database.updateOrganization(org!.id, { trial_ends_at: trialEndsAt }, user.id, user.nome);
        } catch {
          // segue
        }
      }

      const trialEndDate = new Date(trialEndsAt);
      const daysLeft = Math.max(0, Math.ceil((trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

      if (now > trialEndDate) {
        // Expirou período de 14 dias
        try {
          const { Database } = await import('@/lib/db/database');
          Database.updateOrganization(org!.id, { subscription_status: 'SUSPENSO', trial_ends_at: trialEndsAt }, user.id, user.nome);
          subscriptionStatus = 'SUSPENSO';
        } catch {
          // Segue
        }
      }

      trialInfo = {
        is_trial: true,
        ends_at: trialEndsAt,
        days_left: daysLeft,
      };
    }

    // Durante o Trial de 14 dias ou para Super Admin, todos os módulos ficam 100% liberados
    const activeModules = (subscriptionStatus === 'TRIAL' || user.is_super_admin || user.perfil === 'SUPER_ADMIN')
      ? [...ALL_MODULES]
      : (org?.modules && org.modules.length > 0 ? org.modules : [...ALL_MODULES]);

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        nome: user.nome,
        email: user.email,
        cargo: user.cargo,
        perfil: user.perfil,
        status: user.status,
        ultimo_acesso: user.ultimo_acesso,
        is_super_admin: Boolean(user.is_super_admin || user.perfil === 'SUPER_ADMIN'),
      },
      organization: org,
      permissions,
      modules: activeModules,
      subscription_status: subscriptionStatus,
      trial: trialInfo,
    }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json({ authenticated: false, error: error.message }, { status: 401, headers: NO_CACHE_HEADERS });
  }
}
