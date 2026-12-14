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

export async function POST(req: Request) {
  try {
    const auth = await checkSuperAdmin();
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await req.json();

    const skus_count = Number(body.skus_count ?? 1000);
    const users_count = Number(body.users_count ?? 2);
    const warehouses_count = Number(body.warehouses_count ?? 1);
    const modules = Array.isArray(body.modules)
      ? body.modules
      : Array.isArray(body.selected_modules)
      ? body.selected_modules
      : [];
    const billing_cycle = body.billing_cycle === 'ANUAL' ? 'ANUAL' : 'MENSAL';
    const discount_percent = body.discount_percent !== undefined ? Number(body.discount_percent) : 0;
    const setup_fee = body.setup_fee !== undefined ? Number(body.setup_fee) : undefined;

    const calculation = Database.calculateSaaSPricing({
      skus_count,
      users_count,
      warehouses_count,
      modules,
      billing_cycle,
      discount_percent,
      setup_fee,
    });

    return NextResponse.json({
      success: true,
      calculation,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao calcular precificação dinâmica' },
      { status: 400 }
    );
  }
}
