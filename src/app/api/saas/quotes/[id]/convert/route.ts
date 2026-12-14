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

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await checkSuperAdmin();
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      // Body é opcional se os dados padrão do orçamento forem usados
      body = {};
    }

    const adminName = body.admin_nome || body.name;
    const adminEmail = body.admin_email || body.email;
    const adminPassword = body.admin_password || body.password;
    const adminTelefone = body.admin_telefone || body.telefone;

    const result = Database.convertSaaSQuoteToTenant(
      id,
      {
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        telefone: adminTelefone,
      },
      auth.current.user.nome || auth.current.user.email
    );

    return NextResponse.json(
      {
        success: true,
        message: `Orçamento ${result.quote.quote_number} aprovado e distribuidora provisionada com sucesso`,
        quote: result.quote,
        tenant: result.tenant,
        admin: {
          id: result.admin.id,
          nome: result.admin.nome,
          email: result.admin.email,
          perfil: result.admin.perfil,
          cargo: result.admin.cargo,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao converter orçamento em distribuidora' },
      { status: 400 }
    );
  }
}
