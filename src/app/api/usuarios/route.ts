import { NextResponse } from 'next/server';
import { assertPermission } from '@/lib/auth/session';
import { Database } from '@/lib/db/database';

export async function GET() {
  try {
    const { org } = await assertPermission('USERS_VIEW');
    const users = Database.getUsersByOrganization(org.id).map((u) => ({
      id: u.id,
      nome: u.nome,
      email: u.email,
      telefone: u.telefone,
      cargo: u.cargo,
      perfil: u.perfil,
      status: u.status,
      ultimo_acesso: u.ultimo_acesso,
      created_at: u.created_at,
    }));
    return NextResponse.json({ 
      users, 
      max_users: org.max_users || 10,
      plan_id: org.plan_id || 'pro'
    });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado') ? 401 : 403;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function POST(req: Request) {
  try {
    const { user: author, org } = await assertPermission('USERS_CREATE');
    const body = await req.json();

    const { nome, email, senha, cargo, perfil, telefone } = body;

    if (!nome || !email || !senha || !perfil) {
      return NextResponse.json(
        { error: 'Nome, E-mail, Senha e Perfil de acesso são obrigatórios' },
        { status: 400 }
      );
    }

    const currentUsers = Database.getUsersByOrganization(org.id);
    if (org.max_users && currentUsers.length >= org.max_users) {
      return NextResponse.json(
        { error: `Limite de usuários atingido (${currentUsers.length}/${org.max_users}). Faça upgrade do plano para adicionar mais colaboradores.` },
        { status: 403 }
      );
    }

    const newUser = Database.createUser(
      {
        organization_id: org.id,
        nome: nome.trim(),
        email: email.trim(),
        telefone: telefone?.trim() || '',
        cargo: cargo?.trim() || perfil,
        perfil,
        status: 'ATIVO',
        password_hash: senha,
      },
      { id: author.id, nome: author.nome }
    );

    return NextResponse.json({ success: true, user: newUser }, { status: 201 });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado') ? 401 : error.message.includes('Permissão negada') ? 403 : 400;
    return NextResponse.json({ error: error.message }, { status });
  }
}
