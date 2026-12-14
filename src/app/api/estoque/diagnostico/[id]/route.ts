import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';
import { StockForensicDiagnosticService } from '@/lib/db/stock-forensic-diagnostic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('STOCK_VIEW', auth.user);

    const { id } = await params;
    const diagnostic = StockForensicDiagnosticService.diagnoseProduct(auth.org.id, id);

    return NextResponse.json({ diagnostic, success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao gerar diagnóstico do produto' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
