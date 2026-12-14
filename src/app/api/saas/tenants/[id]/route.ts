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

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await checkSuperAdmin();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    const tenant = Database.getTenantById(id);

    if (!tenant) {
      return NextResponse.json({ error: 'Distribuidora não encontrada' }, { status: 404 });
    }

    return NextResponse.json({ success: true, tenant });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao buscar distribuidora' }, { status: 500 });
  }
}

export async function PUT(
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

    const updated = Database.updateTenant(id, {
      nome_fantasia: body.nome_fantasia?.trim(),
      razao_social: body.razao_social?.trim(),
      cnpj: body.cnpj?.trim(),
      email: body.email?.toLowerCase().trim(),
      telefone: body.telefone?.trim(),
      logo: body.logo,
      endereco: body.endereco?.trim(),
      numero: body.numero?.trim(),
      complemento: body.complemento?.trim(),
      bairro: body.bairro?.trim(),
      cidade: body.cidade?.trim(),
      estado: body.estado?.trim(),
      cep: body.cep?.trim(),
      plan_id: body.plan_id,
      modules: body.modules,
      subscription_status: body.subscription_status,
      max_users: body.max_users !== undefined ? Number(body.max_users) : undefined,
      max_warehouses: body.max_warehouses !== undefined ? Number(body.max_warehouses) : undefined,
      max_products: body.max_products !== undefined ? Number(body.max_products) : undefined,
      trial_ends_at: body.trial_ends_at,
    });

    const enriched = Database.getTenantById(id);

    return NextResponse.json({
      success: true,
      message: 'Distribuidora atualizada com sucesso',
      tenant: enriched || updated,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao atualizar distribuidora' }, { status: 400 });
  }
}
