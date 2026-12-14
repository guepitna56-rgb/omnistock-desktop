import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('SELLERS_VIEW', auth.user);

    const sellers = Database.getSellers(auth.org.id);

    return NextResponse.json({ sellers });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao listar vendedores' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('SELLERS_CONFIG', auth.user);

    const body = await req.json();
    const { user_id, commission_rate, max_discount_rate, status } = body;

    if (!user_id) {
      return NextResponse.json({ error: 'Identificador do vendedor (user_id) é obrigatório' }, { status: 400 });
    }

    const profile = Database.saveUserSalesProfile(
      auth.org.id,
      user_id,
      { commission_rate, max_discount_rate, status },
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({ profile, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao configurar vendedor' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
