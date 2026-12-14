'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import { 
  FileText, 
  Search, 
  Download, 
  Printer, 
  Loader2 
} from 'lucide-react';

export default function RelatorioMovimentacoesPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tipoFilter, setTipoFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchReport = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (tipoFilter !== 'all') params.set('tipo', tipoFilter);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      const res = await fetch(`/api/relatorios/movimentacoes?${params.toString()}`);
      const json = await res.json();
      if (res.ok) {
        setData(json.data || []);
      }
    } catch {}
    finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [tipoFilter, startDate, endDate]);

  const exportCSV = () => {
    if (data.length === 0) return;

    const headers = ['Data', 'SKU', 'Produto', 'Tipo', 'Quantidade', 'Saldo_Anterior', 'Saldo_Posterior', 'Deposito', 'Local', 'Operador', 'Motivo', 'Referencia'];
    const rows = data.map((m) => [
      new Date(m.created_at).toLocaleString('pt-BR'),
      m.produto_sku,
      `"${m.produto_nome.replace(/"/g, '""')}"`,
      m.tipo,
      m.quantidade,
      m.saldo_anterior,
      m.saldo_posterior,
      `"${m.deposito_nome}"`,
      m.localizacao_codigo,
      `"${m.user_nome}"`,
      `"${m.motivo.replace(/"/g, '""')}"`,
      m.referencia || '',
    ]);

    const csvContent = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `relatorio_movimentacoes_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <AppLayout requiredPermission="STOCK_HISTORY_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <FileText className="w-7 h-7 text-blue-600" />
              Relatório de Movimentações Físicas
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Extrato detalhado de transações de entrada, saída, ajustes e transferências para auditoria e conferência.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium rounded-lg text-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              Imprimir
            </button>
            <button
              onClick={exportCSV}
              disabled={data.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-xs transition-colors shadow-xs disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Exportar CSV
            </button>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3">
          <select
            value={tipoFilter}
            onChange={(e) => setTipoFilter(e.target.value)}
            className="border border-slate-300 rounded-lg text-sm px-3 py-2 bg-white text-slate-700"
          >
            <option value="all">Todos os Tipos de Movimento</option>
            <option value="ENTRADA">Entrada</option>
            <option value="SAIDA">Saída</option>
            <option value="AJUSTE_ENTRADA">Ajuste Positivo (+)</option>
            <option value="AJUSTE_SAIDA">Ajuste Negativo (-)</option>
            <option value="TRANSFERENCIA">Transferência</option>
            <option value="INVENTARIO">Inventário</option>
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="border border-slate-300 rounded-lg text-xs px-2.5 py-2 bg-white text-slate-700"
            title="Data inicial"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="border border-slate-300 rounded-lg text-xs px-2.5 py-2 bg-white text-slate-700"
            title="Data final"
          />
        </div>

        {/* Tabela do Relatório */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-2" />
              <p className="text-sm">Gerando relatório de movimentações...</p>
            </div>
          ) : data.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              Nenhuma movimentação localizada para o período selecionado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Data</th>
                    <th className="px-4 py-3">Produto & SKU</th>
                    <th className="px-4 py-3 text-center">Tipo</th>
                    <th className="px-4 py-3 text-right">Qtd.</th>
                    <th className="px-4 py-3 text-right">Saldo Ant. ➔ Post.</th>
                    <th className="px-4 py-3">Localização</th>
                    <th className="px-4 py-3">Motivo</th>
                    <th className="px-4 py-3">Operador</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                        {new Date(m.created_at).toLocaleString('pt-BR')}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <div>{m.produto_nome}</div>
                        <div className="font-mono text-slate-400">{m.produto_sku}</div>
                      </td>
                      <td className="px-4 py-3 text-center font-bold">
                        {m.tipo}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-slate-900">
                        {m.quantidade > 0 ? `+${m.quantidade}` : m.quantidade} {m.produto_unidade}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-500 whitespace-nowrap">
                        {m.saldo_anterior} ➔ <strong className="text-slate-900">{m.saldo_posterior}</strong>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">{m.deposito_nome}</div>
                        <div className="font-mono text-slate-400">{m.localizacao_codigo}</div>
                      </td>
                      <td className="px-4 py-3 max-w-xs truncate text-slate-600">
                        {m.motivo}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {m.user_nome}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
