import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';

export async function GET(req: NextRequest) {
  try {
    // Autenticação via Header X-API-Key ou query parameter api_key
    const headerKey = req.headers.get('x-api-key');
    const { searchParams } = new URL(req.url);
    const queryKey = searchParams.get('api_key');
    const keyToValidate = headerKey || queryKey;

    if (!keyToValidate) {
      return NextResponse.json({ 
        error: 'Chave de integração não fornecida. Envie o cabeçalho "X-API-Key" ou parâmetro "?api_key=".' 
      }, { status: 401 });
    }

    const auth = Database.validateIntegrationApiKey(keyToValidate);
    if (!auth.valid || !auth.orgId || !auth.key) {
      return NextResponse.json({ 
        error: 'Chave de integração inválida, expirada ou inativa.' 
      }, { status: 403 });
    }

    if (!auth.key.permite_consulta_estoque) {
      return NextResponse.json({ 
        error: 'Esta chave de integração não possui permissão para consulta de saldo de estoque.' 
      }, { status: 403 });
    }

    const organization_id = auth.orgId;
    const stockList = Database.getConsolidatedStockForIntegration(organization_id);

    return NextResponse.json({
      success: true,
      canal: auth.key.canal,
      nome_integracao: auth.key.nome,
      total_produtos: stockList.length,
      data: stockList,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao sincronizar estoque para integração externa' },
      { status: 500 }
    );
  }
}
