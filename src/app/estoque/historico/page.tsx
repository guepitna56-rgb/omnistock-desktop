'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import { 
  History, 
  Search, 
  Filter, 
  Eye, 
  Warehouse, 
  Layers, 
  Loader2, 
  AlertCircle, 
  X, 
  ChevronLeft, 
  ChevronRight,
  ShieldCheck,
  Calendar
} from 'lucide-react';
import { MovementType } from '@/lib/db/types';

interface MovementItem {
  id: string;
  produto_nome: string;
  produto_sku: string;
  produto_unidade: string;
  deposito_nome: string;
  localizacao_codigo: string;
  tipo: MovementType;
  quantidade: number;
  saldo_anterior: number;
  saldo_posterior: number;
  motivo: string;
  observacao?: string;
  referencia?: string;
  user_nome: string;
  created_at: string;
}

const MOVEMENT_BADGES: Record<MovementType, { label: string; color: string }> = {
  ENTRADA: { label: 'Entrada', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  SAIDA: { label: 'Saída', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  AJUSTE_ENTRADA: { label: 'Ajuste (+)', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  AJUSTE_SAIDA: { label: 'Ajuste (-)', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  TRANSFERENCIA: { label: 'Transferência', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  INVENTARIO: { label: 'Inventário', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
};

export default function HistoricoMovimentacoesPage() {
  const [movements, setMovements] = useState<MovementItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [search, setSearch] = useState('');
  const [tipoFilter, setTipoFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [totalCount, setTotalCount] = useState(0);

  // Modal de Detalhe Imutável
  const [viewingMov, setViewingMov] = useState<MovementItem | null>(null);

  const fetchMovements = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: pageSize.toString(),
      });
      if (search.trim()) params.set('search', search.trim());
      if (tipoFilter !== 'all') params.set('tipo', tipoFilter);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      const res = await fetch(`/api/estoque/movimentacoes?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setMovements(data.movements || []);
        setTotalCount(data.total || 0);
      }
    } catch {
      // Ignora erro
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      fetchMovements();
    }, 250);
    return () => clearTimeout(handler);
  }, [search, tipoFilter, startDate, endDate, page, pageSize]);

  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  const handleClearFilters = () => {
    setSearch('');
    setTipoFilter('all');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  return (
    <AppLayout requiredPermission="STOCK_HISTORY_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <History className="w-7 h-7 text-blue-600" />
            Histórico & Auditoria de Movimentações
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Registro imutável de todas as entradas, saídas, transferências e ajustes físicos realizados no estoque.
          </p>
        </div>

        {/* Filtros */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="relative md:col-span-5">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por Produto, SKU, Motivo ou Referência..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={tipoFilter}
                onChange={(e) => { setTipoFilter(e.target.value); setPage(1); }}
                className="w-full border border-slate-300 rounded-lg text-sm px-3 py-2 text-slate-700 bg-white"
              >
                <option value="all">Todos os Tipos de Movimento</option>
                <option value="ENTRADA">Entrada</option>
                <option value="SAIDA">Saída</option>
                <option value="AJUSTE_ENTRADA">Ajuste Positivo (+)</option>
                <option value="AJUSTE_SAIDA">Ajuste Negativo (-)</option>
                <option value="TRANSFERENCIA">Transferência</option>
                <option value="INVENTARIO">Inventário</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
                className="w-full border border-slate-300 rounded-lg text-xs px-2.5 py-2 text-slate-700 bg-white"
                title="Data inicial"
              />
            </div>

            <div className="md:col-span-2">
              <input
                type="date"
                value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
                className="w-full border border-slate-300 rounded-lg text-xs px-2.5 py-2 text-slate-700 bg-white"
                title="Data final"
              />
            </div>
          </div>

          {(search || tipoFilter !== 'all' || startDate || endDate) && (
            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                onClick={handleClearFilters}
                className="text-xs text-blue-600 hover:text-blue-800 font-medium hover:underline flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                Limpar Filtros
              </button>
            </div>
          )}
        </div>

        {/* Tabela de Movimentações */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
              <p className="text-sm">Carregando histórico de movimentações...</p>
            </div>
          ) : movements.length === 0 ? (
            <div className="p-12 text-center max-w-md mx-auto">
              <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-900">Nenhuma movimentação registrada</h3>
              <p className="text-sm text-slate-500 mt-1">
                Todas as operações de entrada, saída e ajuste alimentarão esta trilha auditada em tempo real.
              </p>
            </div>
          ) : (
            <div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600 border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                    <tr>
                      <th className="px-6 py-3">Data / Hora</th>
                      <th className="px-6 py-3">Produto & SKU</th>
                      <th className="px-6 py-3 text-center">Tipo</th>
                      <th className="px-6 py-3 text-right">Qtd.</th>
                      <th className="px-6 py-3 text-right">Saldo Ant. ➔ Post.</th>
                      <th className="px-6 py-3">Localização</th>
                      <th className="px-6 py-3">Operador</th>
                      <th className="px-6 py-3 text-right">Detalhe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {movements.map((mov) => {
                      const badge = MOVEMENT_BADGES[mov.tipo] || {
                        label: mov.tipo,
                        color: 'bg-slate-100 text-slate-700 border-slate-200',
                      };
                      return (
                        <tr key={mov.id} className="hover:bg-slate-50/75 transition-colors">
                          <td className="px-6 py-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                            {new Date(mov.created_at).toLocaleString('pt-BR')}
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-900 text-xs">{mov.produto_nome}</div>
                            <div className="font-mono text-[11px] text-slate-400">SKU: {mov.produto_sku}</div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border ${badge.color}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right font-bold text-slate-900">
                            {mov.quantidade > 0 ? `+${mov.quantidade}` : mov.quantidade} {mov.produto_unidade}
                          </td>
                          <td className="px-6 py-4 text-right text-xs whitespace-nowrap">
                            <span className="text-slate-400">{mov.saldo_anterior}</span>{' '}
                            <span className="text-slate-300">➔</span>{' '}
                            <strong className="text-slate-900">{mov.saldo_posterior}</strong>
                          </td>
                          <td className="px-6 py-4 text-xs">
                            <div className="text-slate-700 font-medium">{mov.deposito_nome}</div>
                            <div className="font-mono text-slate-400 mt-0.5">{mov.localizacao_codigo}</div>
                          </td>
                          <td className="px-6 py-4 text-xs text-slate-600">
                            {mov.user_nome}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => setViewingMov(mov)}
                              title="Visualizar Detalhes Imutáveis"
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Paginação */}
              <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                <span>
                  Mostrando {movements.length} de {totalCount} registro(s) de movimentação
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span>
                    Página <strong>{page}</strong> de <strong>{totalPages}</strong>
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="p-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal de Detalhes da Movimentação (Imutável, Seção 17) */}
        {viewingMov && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-semibold text-slate-900">Registro de Movimentação Imutável</h3>
                </div>
                <button
                  onClick={() => setViewingMov(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-600 flex items-center justify-between">
                  <span>ID: {viewingMov.id}</span>
                  <span>{new Date(viewingMov.created_at).toLocaleString('pt-BR')}</span>
                </div>

                <div className="grid grid-cols-2 gap-3 py-2 border-y border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 block font-semibold uppercase">Produto:</span>
                    <span className="font-bold text-slate-900 text-sm mt-0.5 block">{viewingMov.produto_nome}</span>
                    <span className="font-mono text-slate-500">SKU: {viewingMov.produto_sku}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block font-semibold uppercase">Tipo de Operação:</span>
                    <span className="inline-flex mt-1 items-center px-2.5 py-0.5 rounded-full text-xs font-bold border bg-blue-50 text-blue-700 border-blue-200">
                      {viewingMov.tipo}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block font-semibold uppercase">Depósito & Local:</span>
                    <span className="font-medium text-slate-800 block mt-0.5">{viewingMov.deposito_nome}</span>
                    <span className="font-mono text-slate-500">{viewingMov.localizacao_codigo}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block font-semibold uppercase">Operador Responsável:</span>
                    <span className="font-medium text-slate-800 block mt-0.5">{viewingMov.user_nome}</span>
                  </div>
                </div>

                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg flex items-center justify-between">
                  <div>
                    <span className="text-xs text-emerald-800 block font-semibold">Conciliação de Saldo:</span>
                    <span className="text-xs text-emerald-700">
                      Anterior: <strong>{viewingMov.saldo_anterior}</strong> ➔ Posterior:{' '}
                      <strong>{viewingMov.saldo_posterior}</strong>
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-emerald-800 block">Variação:</span>
                    <span className="text-lg font-extrabold text-emerald-900">
                      {viewingMov.quantidade > 0 ? `+${viewingMov.quantidade}` : viewingMov.quantidade}{' '}
                      {viewingMov.produto_unidade}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold uppercase block">Motivo:</span>
                    <p className="text-slate-800 font-medium mt-0.5">{viewingMov.motivo}</p>
                  </div>

                  {viewingMov.referencia && (
                    <div>
                      <span className="text-slate-400 font-semibold uppercase block">Documento de Referência:</span>
                      <p className="text-slate-800 font-mono mt-0.5">{viewingMov.referencia}</p>
                    </div>
                  )}

                  {viewingMov.observacao && (
                    <div>
                      <span className="text-slate-400 font-semibold uppercase block">Observação Operacional:</span>
                      <p className="text-slate-600 mt-0.5 italic">{viewingMov.observacao}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewingMov(null)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium rounded-lg text-xs"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
