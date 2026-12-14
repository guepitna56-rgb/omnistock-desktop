import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('SALES_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const start_date = searchParams.get('start_date') || undefined;
    const end_date = searchParams.get('end_date') || undefined;
    const status = searchParams.get('status') || undefined;
    const seller_id = searchParams.get('seller_id') || undefined;
    const customer_id = searchParams.get('customer_id') || undefined;
    const format = searchParams.get('format') || 'json';

    const report = Database.getSalesReport(auth.org.id, {
      start_date,
      end_date,
      status,
      seller_id,
      customer_id,
    });

    if (format === 'csv') {
      const headers = [
        'Número',
        'Data',
        'Cliente',
        'Documento',
        'Vendedor',
        'Status',
        'Itens',
        'Unidades',
        'Subtotal (R$)',
        'Desconto (R$)',
        'Frete (R$)',
        'Total (R$)',
        'Aprovado Em',
      ];

      const rows = report.map((r) => [
        `"${r.order_number}"`,
        `"${r.order_date}"`,
        `"${r.customer_name.replace(/"/g, '""')}"`,
        `"${r.customer_document}"`,
        `"${r.seller_name.replace(/"/g, '""')}"`,
        `"${r.status}"`,
        r.total_items,
        r.total_units,
        r.subtotal.toFixed(2),
        r.discount.toFixed(2),
        r.freight.toFixed(2),
        r.total.toFixed(2),
        `"${r.approved_at || ''}"`,
      ]);

      const csvContent = [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n');

      return new NextResponse(csvContent, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="relatorio-vendas-${new Date().toISOString().split('T')[0]}.csv"`,
        },
      });
    }

    return NextResponse.json({ report, total: report.length });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao gerar relatório de vendas' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
