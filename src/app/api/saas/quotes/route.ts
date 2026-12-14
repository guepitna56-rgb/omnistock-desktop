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

export async function GET(req: Request) {
  try {
    const auth = await checkSuperAdmin();
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const status = searchParams.get('status') || undefined;

    const quotes = Database.getSaaSQuotes({ search, status });
    const metrics = Database.getSaaSQuoteMetrics();

    return NextResponse.json({
      success: true,
      quotes,
      metrics,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao listar orçamentos' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = await checkSuperAdmin();
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await req.json();

    if (!body.client_name || !body.client_name.trim()) {
      return NextResponse.json(
        { error: 'A razão social ou nome da distribuidora é obrigatório' },
        { status: 400 }
      );
    }

    if (!body.client_email || !body.client_email.trim()) {
      return NextResponse.json(
        { error: 'O e-mail de contato da distribuidora é obrigatório' },
        { status: 400 }
      );
    }

    const quote = Database.createSaaSQuote(
      {
        client_name: body.client_name.trim(),
        client_trade_name: body.client_trade_name?.trim(),
        client_document: body.client_document?.trim(),
        client_email: body.client_email.toLowerCase().trim(),
        client_phone: body.client_phone?.trim(),
        city: body.city?.trim(),
        state: body.state?.trim(),
        skus_count: body.skus_count !== undefined ? Number(body.skus_count) : 1000,
        users_count: body.users_count !== undefined ? Number(body.users_count) : 2,
        warehouses_count: body.warehouses_count !== undefined ? Number(body.warehouses_count) : 1,
        selected_modules: Array.isArray(body.selected_modules) ? body.selected_modules : [],
        billing_cycle: body.billing_cycle === 'ANUAL' ? 'ANUAL' : 'MENSAL',
        discount_percent: body.discount_percent !== undefined ? Number(body.discount_percent) : 0,
        setup_fee: body.setup_fee !== undefined ? Number(body.setup_fee) : undefined,
        status: body.status || 'RASCUNHO',
        valid_until: body.valid_until,
        notes: body.notes?.trim(),
      },
      auth.current.user.nome || auth.current.user.email
    );

    return NextResponse.json(
      {
        success: true,
        message: `Orçamento ${quote.quote_number} criado com sucesso`,
        quote,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao criar orçamento' },
      { status: 400 }
    );
  }
}
