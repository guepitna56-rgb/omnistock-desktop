import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';
import { notifyN8nTrialActivated } from '@/lib/services/n8n-trial-notifier';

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

export async function GET(req: Request) {
  try {
    const auth = await checkSuperAdmin();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const status = searchParams.get('status') || undefined;
    const subscription_status = searchParams.get('subscription_status') || undefined;
    const plan_id = searchParams.get('plan_id') || undefined;

    const tenants = Database.getTenants({
      search,
      status,
      subscription_status,
      plan_id,
    });

    return NextResponse.json({ success: true, tenants });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao listar distribuidoras' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await checkSuperAdmin();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await req.json();

    // Validações de campos obrigatórios
    if (!body.nome_fantasia || !body.nome_fantasia.trim()) {
      return NextResponse.json({ error: 'Nome fantasia da distribuidora é obrigatório' }, { status: 400 });
    }
    if (!body.cnpj || !body.cnpj.trim()) {
      return NextResponse.json({ error: 'CNPJ da distribuidora é obrigatório' }, { status: 400 });
    }
    if (!body.email || !body.email.trim()) {
      return NextResponse.json({ error: 'E-mail corporativo da distribuidora é obrigatório' }, { status: 400 });
    }
    if (!body.admin_nome || !body.admin_nome.trim()) {
      return NextResponse.json({ error: 'Nome do administrador geral é obrigatório' }, { status: 400 });
    }
    if (!body.admin_email || !body.admin_email.trim()) {
      return NextResponse.json({ error: 'E-mail de login do administrador geral é obrigatório' }, { status: 400 });
    }
    if (!body.admin_password || body.admin_password.length < 4) {
      return NextResponse.json({ error: 'A senha do administrador geral deve conter pelo menos 4 caracteres' }, { status: 400 });
    }

    const result = Database.createTenantWithAdmin({
      nome_fantasia: body.nome_fantasia.trim(),
      razao_social: body.razao_social?.trim() || body.nome_fantasia.trim(),
      cnpj: body.cnpj.trim(),
      email: body.email.toLowerCase().trim(),
      telefone: body.telefone?.trim() || '',
      logo: body.logo,
      endereco: body.endereco?.trim() || '',
      numero: body.numero?.trim() || '',
      complemento: body.complemento?.trim() || '',
      bairro: body.bairro?.trim() || '',
      cidade: body.cidade?.trim() || '',
      estado: body.estado?.trim() || '',
      cep: body.cep?.trim() || '',
      plan_id: body.plan_id || 'starter',
      modules: body.modules,
      subscription_status: body.subscription_status || 'ATIVO',
      max_users: body.max_users !== undefined ? Number(body.max_users) : undefined,
      max_warehouses: body.max_warehouses !== undefined ? Number(body.max_warehouses) : undefined,
      max_products: body.max_products !== undefined ? Number(body.max_products) : undefined,
      trial_ends_at: body.trial_ends_at,
      admin_nome: body.admin_nome.trim(),
      admin_email: body.admin_email.toLowerCase().trim(),
      admin_password: body.admin_password,
      admin_telefone: body.admin_telefone?.trim(),
    });

    if (result.org.subscription_status === 'TRIAL') {
      notifyN8nTrialActivated({
        name: result.admin.nome,
        email: result.admin.email,
        companyName: result.org.nome_fantasia || result.org.razao_social,
        phone: result.admin.telefone || result.org.telefone,
        cnpj: result.org.cnpj,
        cidade: result.org.cidade,
        estado: result.org.estado,
        plan: result.org.plan_id ? `Plano ${result.org.plan_id.toUpperCase()}` : 'Plano Pro 14 Dias',
        trialDays: 14,
        tenantId: result.org.id,
      }).catch((err) => {
        console.error('[TenantCreate] Erro ao notificar n8n trial:', err);
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Distribuidora e Administrador Geral criados com sucesso',
      tenant: result.org,
      admin: {
        id: result.admin.id,
        nome: result.admin.nome,
        email: result.admin.email,
        cargo: result.admin.cargo,
        perfil: result.admin.perfil,
      },
    }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao criar distribuidora' }, { status: 400 });
  }
}
