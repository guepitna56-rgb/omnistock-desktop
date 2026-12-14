'use client';

import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  TrendingUp, 
  Download, 
  Search, 
  Filter, 
  Calendar, 
  DollarSign, 
  FileSpreadsheet,
  Boxes
} from 'lucide-react';

interface ReportRow {
  id: string;
  order_number: string;
  order_date: string;
  customer_name: string;
  customer_document: string;
  seller_name: string;
  status: string;
  subtotal: number;
  discount: number;
  freight: number;
  total: number;
  total_items: number;
  total_units: number;
  approved_at: string | null;
}

export default function RelatorioVendasPage() {
  const [data, setData] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState('all');

  const fetchReport = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);
      if (status !== 'all') params.append('status', status);

      const res = await fetch(`/api/relatorios/vendas?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.report || []);
      }
    } catch (err) {
      console.error('Erro ao buscar relatório:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [status]);

  const handleExportCSV = () => {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    if (status !== 'all') params.append('status', status);
    params.append('format', 'csv');

    window.open(`/api/relatorios/vendas?${params.toString()}`, '_blank');
  };

  const totalGeral = data.reduce((sum, r) => sum + r.total, 0);
  const totalUnidades = data.reduce((sum, r) => sum + r.total_units, 0);

  return (
    <AppLayout requiredPermission="SALES_VIEW">
      <div className="space-y-6">
        {/* Topo */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-7 h-7 text-[#FF5F15]" />
              Relatório Comercial de Vendas
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Visão analítica de faturamento, pedidos por cliente, vendedor e exportação de dados.
            </p>
          </div>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
        </div>

        {/* Resumo */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total de Pedidos</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">{data.length}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Volume Físico (Unidades)</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-blue-600 mt-2">{totalUnidades} un</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Valor Consolidado</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-2 font-mono">
              R$ {totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-4 shadow-xs">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold text-slate-600">De:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-lg px-2.5 py-1.5 focus:bg-white focus:border-[#FF5F15]"
            />
            <span className="text-xs font-semibold text-slate-600">Até:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-lg px-2.5 py-1.5 focus:bg-white focus:border-[#FF5F15]"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-lg px-3 py-1.5 focus:bg-white focus:border-[#FF5F15]"
            >
              <option value="all">Todos os Status</option>
              <option value="AGUARDANDO_SEPARACAO">Aguardando Separação (Reservado)</option>
              <option value="AGUARDANDO_APROVACAO">Aguardando Aprovação</option>
              <option value="RASCUNHO">Rascunho</option>
              <option value="CANCELADO">Cancelados</option>
            </select>
          </div>

          <button
            onClick={fetchReport}
            className="px-4 py-1.5 bg-[#FF5F15] hover:bg-[#EA580C] text-white text-xs font-bold rounded-lg transition shadow-xs cursor-pointer"
          >
            Filtrar
          </button>
        </div>

        {/* Tabela Analítica */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-12 text-center text-slate-500">
              <div className="w-8 h-8 border-4 border-[#FF5F15] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Carregando dados...
            </div>
          ) : data.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              Nenhum pedido encontrado para o período/filtro informado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-3">Número</th>
                    <th className="py-3 px-3">Data</th>
                    <th className="py-3 px-3">Cliente</th>
                    <th className="py-3 px-3">Vendedor</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Itens</th>
                    <th className="py-3 px-3">Unidades</th>
                    <th className="py-3 px-3 text-right">Total (R$)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-blue-600 text-xs">
                        {r.order_number}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">{r.order_date}</td>
                      <td className="py-3 px-3 text-xs font-semibold text-slate-900">
                        {r.customer_name}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">{r.seller_name}</td>
                      <td className="py-3 px-3 text-xs">
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 font-mono">{r.total_items}</td>
                      <td className="py-3 px-3 text-xs text-slate-600 font-mono">{r.total_units} un</td>
                      <td className="py-3 px-3 text-xs font-mono font-bold text-slate-900 text-right">
                        R$ {r.total.toFixed(2)}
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
