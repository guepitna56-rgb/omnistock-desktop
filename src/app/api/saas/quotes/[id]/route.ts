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

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await checkSuperAdmin();
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    const quote = Database.getSaaSQuoteById(id);

    if (!quote) {
      return NextResponse.json(
        { error: `Orçamento com ID ${id} não encontrado` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      quote,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar orçamento' },
      { status: 500 }
    );
  }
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

    const updated = Database.updateSaaSQuote(
      id,
      body,
      auth.current.user.nome || auth.current.user.email
    );

    return NextResponse.json({
      success: true,
      message: `Orçamento ${updated.quote_number} atualizado com sucesso`,
      quote: updated,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao atualizar orçamento' },
      { status: 400 }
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
    Database.deleteSaaSQuote(id, auth.current.user.nome || auth.current.user.email);

    return NextResponse.json({
      success: true,
      message: 'Orçamento removido com sucesso',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao remover orçamento' },
      { status: 400 }
    );
  }
}
