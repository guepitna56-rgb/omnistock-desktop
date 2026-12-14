import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');

    if (!code || !code.trim()) {
      return NextResponse.json({ error: 'Código de barras ou SKU é obrigatório' }, { status: 400 });
    }

    const result = Database.findProductByCode(auth.org.id, code.trim());

    if (!result) {
      return NextResponse.json({ 
        found: false, 
        message: `Nenhum produto localizado para o código "${code}"` 
      }, { status: 404 });
    }

    return NextResponse.json({
      found: true,
      ...result,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar código no estoque' },
      { status: 500 }
    );
  }
}
