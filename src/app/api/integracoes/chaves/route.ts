import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET() {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('COMPANY_VIEW', auth.user);

    const keys = Database.getIntegrationApiKeys(auth.org.id);
    return NextResponse.json({ keys });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao listar chaves de integração' },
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

    assertPermission('COMPANY_EDIT', auth.user);

    const body = await req.json();
    const { nome, canal, permite_consulta_estoque, permite_criar_pedidos, webhook_url } = body;

    if (!nome || !canal) {
      return NextResponse.json({ error: 'Nome e canal são obrigatórios' }, { status: 400 });
    }

    const key = Database.createIntegrationApiKey(auth.org.id, {
      nome,
      canal,
      permite_consulta_estoque,
      permite_criar_pedidos,
      webhook_url,
    });

    return NextResponse.json({ success: true, key }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao criar chave de integração' },
      { status: 400 }
    );
  }
}
