'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import { 
  FileSpreadsheet, 
  Search, 
  Download, 
  Warehouse, 
  Filter, 
  Loader2, 
  Printer
} from 'lucide-react';

export default function RelatorioEstoquePage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [warehouses, setWarehouses] = useState<any[]>([]);

  const fetchReport = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (warehouseFilter !== 'all') params.set('warehouse_id', warehouseFilter);
      if (statusFilter !== 'all') params.set('status_estoque', statusFilter);

      const res = await fetch(`/api/relatorios/estoque?${params.toString()}`);
      const json = await res.json();
      if (res.ok) {
        setData(json.data || []);
      }
    } catch {}
    finally {
      setLoading(false);
    }
  };

  const loadWarehouses = async () => {
    try {
      const res = await fetch('/api/depositos');
      const json = await res.json();
      setWarehouses(json.warehouses || []);
    } catch {}
  };

  useEffect(() => {
    loadWarehouses();
  }, []);

  useEffect(() => {
    fetchReport();
  }, [search, warehouseFilter, statusFilter]);

  const exportCSV = () => {
    if (data.length === 0) return;

    const headers = ['SKU', 'Codigo_Barras', 'Produto', 'Categoria', 'Unidade', 'Saldo_Fisico', 'Disponivel', 'Estoque_Minimo', 'Status'];
    const rows = data.map((item) => [
      item.sku,
      item.codigo_barras || '',
      `"${item.nome.replace(/"/g, '""')}"`,
      `"${item.categoria_nome}"`,
      item.unidade,
      item.estoque_total,
      item.disponivel,
      item.estoque_minimo,
      item.status_estoque,
    ]);

    const csvContent = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `relatorio_estoque_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <AppLayout requiredPermission="STOCK_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <FileSpreadsheet className="w-7 h-7 text-blue-600" />
              Relatório Consolidado de Estoque
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Visão tabular completa de itens, categorias, saldos físicos e parâmetros operacionais para análise e exportação.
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
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por produto, SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>

          <select
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            className="border border-slate-300 rounded-lg text-sm px-3 py-2 bg-white text-slate-700"
          >
            <option value="all">Todos os Depósitos</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.nome}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-300 rounded-lg text-sm px-3 py-2 bg-white text-slate-700"
          >
            <option value="all">Todos os Status</option>
            <option value="NORMAL">Estoque Normal</option>
            <option value="ESTOQUE_BAIXO">Estoque Baixo</option>
            <option value="SEM_ESTOQUE">Sem Estoque</option>
          </select>
        </div>

        {/* Tabela do Relatório */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-2" />
              <p className="text-sm">Gerando relatório de estoque...</p>
            </div>
          ) : data.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              Nenhum dado encontrado para os filtros aplicados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Produto</th>
                    <th className="px-4 py-3">Categoria</th>
                    <th className="px-4 py-3 text-center">UN</th>
                    <th className="px-4 py-3 text-right">Saldo Físico</th>
                    <th className="px-4 py-3 text-right">Disponível</th>
                    <th className="px-4 py-3 text-right">Est. Mínimo</th>
                    <th className="px-4 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.map((item) => (
                    <tr key={item.product_id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">{item.sku}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{item.nome}</td>
                      <td className="px-4 py-3 text-slate-500">{item.categoria_nome}</td>
                      <td className="px-4 py-3 text-center">{item.unidade}</td>
                      <td className="px-4 py-3 text-right font-extrabold text-slate-900">{item.estoque_total}</td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600">{item.disponivel}</td>
                      <td className="px-4 py-3 text-right text-slate-400">{item.estoque_minimo}</td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold ${
                            item.status_estoque === 'SEM_ESTOQUE'
                              ? 'bg-rose-50 text-rose-700'
                              : item.status_estoque === 'ESTOQUE_BAIXO'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {item.status_estoque}
                        </span>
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
