import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    assertPermission('FINANCE_EXPORT', auth.user);

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || 'receber';
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;

    let csvContent = '';
    let filename = `export_${type}_${new Date().toISOString().substring(0, 10)}.csv`;

    if (type === 'receber') {
      const list = Database.getAccountsReceivable(auth.org.id, { startDate, endDate });
      csvContent = 'Documento;Cliente;Documento Cliente;Pedido;Vencimento;Valor Original;Valor Final;Valor Recebido;Saldo;Status\n';
      list.forEach((r) => {
        csvContent += `"${r.document_number}";"${r.customer_name}";"${r.customer_document}";"${r.order_number}";"${r.due_date}";${r.original_amount.toFixed(2)};${r.final_amount.toFixed(2)};${r.received_amount.toFixed(2)};${r.balance_due.toFixed(2)};"${r.status}"\n`;
      });
    } else if (type === 'pagar') {
      const list = Database.getAccountsPayable(auth.org.id, { startDate, endDate });
      csvContent = 'Documento;Fornecedor;Pedido;Centro de Custo;Vencimento;Valor Original;Valor Final;Valor Pago;Saldo;Status\n';
      list.forEach((p) => {
        csvContent += `"${p.document_number}";"${p.supplier_name}";"${p.order_number}";"${p.cost_center_name}";"${p.due_date}";${p.original_amount.toFixed(2)};${p.final_amount.toFixed(2)};${p.paid_amount.toFixed(2)};${p.balance_due.toFixed(2)};"${p.status}"\n`;
      });
    } else if (type === 'despesas') {
      const list = Database.getExpenses(auth.org.id, { startDate, endDate });
      csvContent = 'Descrição;Categoria;Centro de Custo;Vencimento;Data Pagamento;Valor;Método;Status\n';
      list.forEach((e) => {
        csvContent += `"${e.description}";"${e.category_name}";"${e.cost_center_name}";"${e.due_date}";"${e.payment_date || ''}";${e.amount.toFixed(2)};"${e.payment_method || ''}";"${e.status}"\n`;
      });
    } else if (type === 'comissoes') {
      const list = Database.getCommissions(auth.org.id, { startDate, endDate });
      csvContent = 'Vendedor;Pedido;Base;Percentual;Valor Comissão;Status;Calculado Em\n';
      list.forEach((c) => {
        csvContent += `"${c.seller_name}";"${c.order_number}";${c.base_amount.toFixed(2)};${c.percentage}%;${c.commission_amount.toFixed(2)};"${c.status}";"${c.calculated_at}"\n`;
      });
    } else {
      return NextResponse.json({ error: 'Tipo de exportação não suportado' }, { status: 400 });
    }

    return new Response(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao exportar dados financeiros' }, { status: 400 });
  }
}
