import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';

export async function GET() {
  try {
    const current = await getCurrentUserAndOrg();
    if (!current) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const isSuper = Boolean(current.user.is_super_admin || current.user.perfil === 'SUPER_ADMIN');
    const organization_id = current.org.id;
    const planId = isSuper ? undefined : (current.org.plan_id || 'starter');

    const broadcasts = Database.getSaaSBroadcasts({
      activeOnly: true,
      targetPlan: planId,
    });

    return NextResponse.json({
      success: true,
      broadcasts,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao carregar comunicados ativos' },
      { status: 500 }
    );
  }
}
