import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';
import { QuoteStatus, User, Organization } from '@/lib/db/types';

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

const VALID_STATUSES: QuoteStatus[] = [
  'RASCUNHO',
  'ENVIADO',
  'APROVADO',
  'EXPIRADO',
  'RECUSADO',
];

export async function PATCH(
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

    const status = body.status as QuoteStatus;
    if (!status || !VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        {
          error: `Status de orçamento inválido. Valores válidos: ${VALID_STATUSES.join(', ')}`,
        },
        { status: 400 }
      );
    }

    const updated = Database.updateSaaSQuoteStatus(
      id,
      status,
      auth.current.user.nome || auth.current.user.email
    );

    return NextResponse.json({
      success: true,
      message: `Status do orçamento alterado para ${status} com sucesso`,
      quote: updated,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao alterar status do orçamento' },
      { status: 400 }
    );
  }
}
