import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';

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

export async function GET() {
  try {
    const plans = Database.getSaaSPlans();
    return NextResponse.json({ success: true, plans });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao listar planos' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await checkSuperAdmin();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await req.json();

    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'O nome do plano é obrigatório' }, { status: 400 });
    }

    if (body.price_monthly === undefined || body.price_monthly < 0) {
      return NextResponse.json({ error: 'Preço mensal válido é obrigatório' }, { status: 400 });
    }

    if (!body.modules || !Array.isArray(body.modules) || body.modules.length === 0) {
      return NextResponse.json({ error: 'Pelo menos um módulo deve ser selecionado para o plano' }, { status: 400 });
    }

    const plan = Database.saveSaaSPlan({
      id: body.id,
      name: body.name.trim(),
      description: body.description?.trim() || '',
      price_monthly: Number(body.price_monthly),
      max_users: body.max_users !== undefined ? Number(body.max_users) : 5,
      max_warehouses: body.max_warehouses !== undefined ? Number(body.max_warehouses) : 1,
      max_products: body.max_products !== undefined ? Number(body.max_products) : 5000,
      modules: body.modules,
      active: body.active !== undefined ? Boolean(body.active) : true,
    });

    return NextResponse.json({
      success: true,
      message: 'Plano salvo com sucesso',
      plan,
    }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao salvar plano' }, { status: 400 });
  }
}
