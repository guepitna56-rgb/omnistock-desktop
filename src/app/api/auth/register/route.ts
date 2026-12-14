import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { setSessionCookie } from '@/lib/auth/session';
import { hashCredential } from '@/lib/auth/crypto';
import { notifyN8nTrialActivated } from '@/lib/services/n8n-trial-notifier';

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const {
      nome_fantasia,
      razao_social,
      cnpj,
      email_empresa,
      telefone_empresa,
      cidade,
      estado,
      nome_admin,
      email_admin,
      senha_admin,
      cargo_admin,
    } = body;

    if (!nome_fantasia || !cnpj || !email_admin || !senha_admin || !nome_admin) {
      return NextResponse.json(
        { error: 'Preencha todos os campos obrigatórios (Empresa, CNPJ, Nome, E-mail e Senha)' },
        { status: 400 }
      );
    }

    // 1. Criar Organização com período de avaliação (Trial de 14 dias)
    const TRIAL_DAYS = 14;
    const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const trialModules = ['cadastros', 'estoque', 'compras', 'vendas', 'wms', 'logistica', 'financeiro', 'relatorios'] as const;

    const org = Database.createOrganization({
      nome_fantasia: nome_fantasia.trim(),
      razao_social: (razao_social || nome_fantasia).trim(),
      cnpj: cnpj.trim(),
      email: (email_empresa || email_admin).trim(),
      telefone: telefone_empresa || '',
      endereco: body.endereco || '',
      numero: body.numero || '',
      complemento: body.complemento || '',
      bairro: body.bairro || '',
      cidade: cidade || 'São Paulo',
      estado: estado || 'SP',
      cep: body.cep || '',
      status: 'ATIVO',
      plan_id: 'pro',
      subscription_status: 'TRIAL',
      trial_ends_at: trialEndsAt,
      modules: [...trialModules],
      max_users: 10,
      max_warehouses: 3,
      max_products: 15000,
    });

    // 2. Criar Usuário Administrador
    const user = Database.createUser(
      {
        organization_id: org.id,
        nome: nome_admin.trim(),
        email: email_admin.trim(),
        telefone: body.telefone_admin || telefone_empresa || '',
        cargo: cargo_admin || 'Diretor / Administrador',
        perfil: 'ADMIN',
        status: 'ATIVO',
        password_hash: hashCredential(senha_admin),
        senha_hash: hashCredential(senha_admin),
        ultimo_acesso: new Date().toISOString(),
      },
      { id: 'onboarding', nome: nome_admin }
    );

    // 2.1 Criar Galpão / Depósito Principal para inicialização operacional imediata
    try {
      Database.createWarehouse(
        {
          organization_id: org.id,
          nome: 'Armazém Principal',
          codigo: 'ARM-01',
          tipo_deposito: 'FISICO',
          status: 'ATIVO',
          endereco: body.endereco ? `${body.endereco}, ${cidade || ''} - ${estado || ''}` : `${cidade || 'São Paulo'} - ${estado || 'SP'}`,
        },
        { id: user.id, nome: user.nome }
      );
    } catch {
      // continua caso o depósito já exista
    }

    // 2.2 Criar Categorias Iniciais Padrão para Catálogo Imediato
    try {
      const initialCategories = [
        { nome: 'Alimentos & Mercearia', descricao: 'Alimentos secos, grãos, enlatados e mercearia básica' },
        { nome: 'Bebidas', descricao: 'Refrigerantes, sucos, águas e destilados' },
        { nome: 'Higiene & Limpeza', descricao: 'Produtos de limpeza e higiene' },
        { nome: 'Geral', descricao: 'Categoria inicial padrão da distribuidora' },
      ];

      for (const cat of initialCategories) {
        Database.createCategory(
          {
            organization_id: org.id,
            nome: cat.nome,
            descricao: cat.descricao,
            status: 'ATIVO',
          },
          { id: user.id, nome: user.nome }
        );
      }
    } catch {
      // continua caso ocorra duplicidade
    }

    // 3. Iniciar Sessão Imediata com dados completos de plano e trial
    await setSessionCookie({
      user_id: user.id,
      organization_id: org.id,
      org_name: org.nome_fantasia || org.razao_social,
      nome: user.nome,
      email: user.email,
      perfil: user.perfil,
      is_super_admin: false,
      plan_id: 'pro',
      subscription_status: 'TRIAL',
      modules: [...trialModules],
    });

    // 4. Notificar Agente Executivo do Telegram via n8n (Nome e E-mail de quem entrou no trial)
    notifyN8nTrialActivated({
      name: user.nome,
      email: user.email,
      companyName: org.nome_fantasia || org.razao_social,
      phone: user.telefone || org.telefone,
      cnpj: org.cnpj,
      cidade: org.cidade,
      estado: org.estado,
      plan: 'Plano Pro 14 Dias (Acesso Total)',
      trialDays: TRIAL_DAYS,
      tenantId: org.id,
    }).catch((err) => {
      console.error('[Register] Erro não bloqueante ao notificar n8n:', err);
    });

    return NextResponse.json({ 
      success: true, 
      user, 
      org,
      trial_info: {
        status: 'TRIAL',
        trial_days: TRIAL_DAYS,
        trial_ends_at: trialEndsAt,
      }
    }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao criar conta' }, { status: 400 });
  }
}
