'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  Bell, 
  AlertTriangle, 
  XCircle, 
  ArrowDownCircle, 
  Search, 
  Loader2, 
  Package, 
  CheckCircle2,
  ShoppingCart
} from 'lucide-react';

interface AlertItem {
  id: string;
  product_id: string;
  produto_nome: string;
  produto_sku: string;
  categoria_nome: string;
  unidade: string;
  tipo: 'ESTOQUE_BAIXO' | 'SEM_ESTOQUE';
  estoque_atual: number;
  estoque_minimo: number;
  created_at: string;
}

export default function AlertasPage() {
  const { hasPermission } = useAuth();
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'ESTOQUE_BAIXO' | 'SEM_ESTOQUE'>('all');
  const [search, setSearch] = useState('');

  const canEntry = hasPermission('STOCK_ENTRY');

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/alertas');
      const data = await res.json();
      if (res.ok) {
        setAlerts(data.alerts || []);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const filtered = alerts.filter((a) => {
    const matchesSearch =
      a.produto_nome.toLowerCase().includes(search.toLowerCase()) ||
      a.produto_sku.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' ? true : a.tipo === filterType;
    return matchesSearch && matchesType;
  });

  const totalZerados = alerts.filter((a) => a.tipo === 'SEM_ESTOQUE').length;
  const totalBaixos = alerts.filter((a) => a.tipo === 'ESTOQUE_BAIXO').length;

  return (
    <AppLayout requiredPermission="STOCK_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Bell className="w-7 h-7 text-amber-600" />
            Alertas Operacionais de Estoque
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitoramento preventivo em tempo real de itens que atingiram ponto de pedido ou ruptura total de abastecimento.
          </p>
        </div>

        {/* Cards Resumo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white p-4 rounded-xl border border-rose-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-rose-600 uppercase tracking-wider">Produtos Sem Estoque (Ruptura)</span>
              <p className="text-2xl font-extrabold text-rose-900 mt-1">
                {totalZerados} <span className="text-xs font-normal text-rose-700">itens</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <XCircle className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Abaixo do Estoque Mínimo (Reposição)</span>
              <p className="text-2xl font-extrabold text-amber-900 mt-1">
                {totalBaixos} <span className="text-xs font-normal text-amber-700">itens</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por produto ou SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tipo:</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="border border-slate-300 rounded-lg text-sm px-3 py-2 text-slate-700 bg-white"
            >
              <option value="all">Todos os Alertas</option>
              <option value="SEM_ESTOQUE">Apenas Sem Estoque</option>
              <option value="ESTOQUE_BAIXO">Apenas Estoque Baixo</option>
            </select>
          </div>
        </div>

        {/* Tabela de Alertas */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
              <p className="text-sm">Atualizando alertas de estoque...</p>
            </div>
          ) : alerts.length === 0 ? (
            <div className="p-12 text-center max-w-md mx-auto">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-900">Nenhum alerta pendente</h3>
              <p className="text-sm text-slate-500 mt-1">
                Excelente! Todos os produtos cadastrados estão com seus saldos físicos acima dos níveis mínimos de segurança.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Nenhum alerta localizado para os filtros selecionados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600 border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                  <tr>
                    <th className="px-6 py-3">Produto</th>
                    <th className="px-6 py-3">Categoria</th>
                    <th className="px-6 py-3 text-right">Saldo Atual</th>
                    <th className="px-6 py-3 text-right">Est. Mínimo</th>
                    <th className="px-6 py-3 text-center">Criticidade</th>
                    <th className="px-6 py-3 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((alt) => (
                    <tr key={alt.id} className="hover:bg-slate-50/75 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{alt.produto_nome}</div>
                        <div className="font-mono text-xs text-slate-400">SKU: {alt.produto_sku}</div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">{alt.categoria_nome}</td>
                      <td className="px-6 py-4 text-right font-extrabold text-slate-900">
                        {alt.estoque_atual} {alt.unidade}
                      </td>
                      <td className="px-6 py-4 text-right text-xs text-slate-500">
                        {alt.estoque_minimo} {alt.unidade}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {alt.tipo === 'SEM_ESTOQUE' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3 h-3 text-rose-500" />
                            SEM ESTOQUE
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <AlertTriangle className="w-3 h-3 text-amber-500" />
                            ESTOQUE BAIXO
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {hasPermission('PURCHASES_CREATE') && (
                            <Link
                              href={`/compras/novo?produto_id=${alt.product_id}`}
                              className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium transition-colors"
                              title="Criar pedido de compra para este produto"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>Criar Compra</span>
                            </Link>
                          )}
                          {canEntry && (
                            <Link
                              href={`/estoque/entrada?product_id=${alt.product_id}`}
                              className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-medium transition-colors"
                              title="Registrar entrada manual de estoque"
                            >
                              <ArrowDownCircle className="w-3.5 h-3.5" />
                              <span>Repor Estoque</span>
                            </Link>
                          )}
                        </div>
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
