'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  DollarSign, 
  Clock, 
  AlertTriangle, 
  TrendingUp, 
  Search, 
  RefreshCw, 
  ArrowLeft, 
  SlidersHorizontal, 
  Package, 
  Zap, 
  CheckCircle2, 
  Flame, 
  ArrowRight,
  Filter,
  Sparkles
} from 'lucide-react';
import { StagnantProductItem, StagnantStockSummary, StockTurnoverVelocity } from '@/lib/db/types';

export default function StagnantStockPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState<StagnantStockSummary | null>(null);
  const [items, setItems] = useState<StagnantProductItem[]>([]);

  // Filtros
  const [search, setSearch] = useState('');
  const [velocityFilter, setVelocityFilter] = useState<StockTurnoverVelocity | 'TODOS'>('TODOS');
  const [onlyStagnant, setOnlyStagnant] = useState(false);

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (onlyStagnant) {
        params.append('apenas_parados', 'true');
      } else if (velocityFilter !== 'TODOS') {
        params.append('velocidade', velocityFilter);
      }

      const res = await fetch(`/api/estoque/parados?${params.toString()}`);
      if (!res.ok) throw new Error('Falha ao carregar análise de capital parado');
      const data = await res.json();

      setSummary(data.summary);
      setItems(data.items || []);
    } catch (err) {
      console.error('Erro ao buscar capital parado:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [velocityFilter, onlyStagnant]);

  const handleShowStagnantClick = () => {
    setOnlyStagnant(true);
    setVelocityFilter('TODOS');
  };

  const handleShowAllClick = () => {
    setOnlyStagnant(false);
    setVelocityFilter('TODOS');
  };

  return (
    <AppLayout>
      <div className="space-y-3.5 pb-5">
        {/* CABEÇALHO */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link 
                href="/estoque"
                className="text-slate-500 hover:text-slate-800 flex items-center gap-1 text-xs transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao Estoque
              </Link>
              <span className="text-slate-300">/</span>
              <span className="text-blue-700 text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-blue-600" /> Gestão de Capital Imobilizado
              </span>
            </div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900 flex items-center gap-3">
              <Clock className="w-5 h-5 text-blue-600" />
              Produtos Parados & Giro de Estoque
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Identifique dinheiro parado há mais de 90 dias e tome ações de desova para liberar fluxo de caixa.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-xs text-xs font-medium flex items-center gap-2 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
              Recalcular Giro
            </button>
          </div>
        </div>

        {/* CARD CENTRAL */}
        {summary && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-3.5">
              {/* BLOCO ESQUERDO: TOTAL GERAL E BOTÃO PRINCIPAL */}
              <div className="space-y-4 max-w-sm">
                <div>
                  <span className="text-blue-700 text-xs font-bold uppercase tracking-wider block">
                    Capital Parado
                  </span>
                  <span className="text-slate-500 text-sm font-semibold tracking-wider uppercase block mt-0.5">
                    ESTOQUE
                  </span>
                  <div className="text-xl md:text-4xl font-bold text-slate-900 mt-1">
                    R$ {summary.valor_total_estoque.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-xs text-slate-500 block mt-1">
                    Valor total de custo imobilizado no armazém
                  </span>
                </div>

                <button
                  onClick={handleShowStagnantClick}
                  className={`w-full sm:w-auto px-5 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition shadow-xs cursor-pointer ${
                    onlyStagnant
                      ? 'bg-rose-700 text-white shadow-xs ring-2 ring-rose-400'
                      : 'bg-rose-600 hover:bg-rose-700 text-white'
                  }`}
                >
                  <Flame className="w-4 h-4" />
                  Mostrar produtos parados ({summary.total_itens_parados})
                </button>
              </div>

              {/* BLOCO DIREITO: GRID COM AS 4 FAIXAS DE GIRO */}
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* GIRO RÁPIDO */}
                <div 
                  onClick={() => { setOnlyStagnant(false); setVelocityFilter('RAPIDO'); }}
                  className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200 hover:border-emerald-300 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span>Em giro rápido</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  </div>
                  <div className="text-xl font-bold text-emerald-700">
                    R$ {summary.em_giro_rapido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    Vendido nos últimos 15 dias
                  </span>
                </div>

                {/* GIRO MÉDIO */}
                <div 
                  onClick={() => { setOnlyStagnant(false); setVelocityFilter('MEDIO'); }}
                  className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200 hover:border-blue-300 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span>Giro médio</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  </div>
                  <div className="text-xl font-bold text-blue-700">
                    R$ {summary.giro_medio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    Vendido entre 16 e 45 dias
                  </span>
                </div>

                {/* BAIXO GIRO */}
                <div 
                  onClick={() => { setOnlyStagnant(false); setVelocityFilter('BAIXO'); }}
                  className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200 hover:border-amber-300 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span>Baixo giro</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  </div>
                  <div className="text-xl font-bold text-amber-700">
                    R$ {summary.baixo_giro.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    Vendido entre 46 e 89 dias
                  </span>
                </div>

                {/* PARADO (+90 DIAS) */}
                <div 
                  onClick={handleShowStagnantClick}
                  className={`p-3.5 rounded-xl border transition cursor-pointer ${
                    onlyStagnant 
                      ? 'bg-rose-50 border-rose-300 ring-1 ring-rose-400' 
                      : 'bg-slate-50/80 border-slate-200 hover:border-rose-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="text-rose-700 font-bold">Parado</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                  </div>
                  <div className="text-xl font-bold text-rose-700">
                    R$ {summary.parado_mais_90d.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-[11px] text-rose-600 mt-0.5 block font-medium">
                    Sem venda há mais de 90 dias
                  </span>
                </div>
              </div>
            </div>

            {/* BARRA PROPORCIONAL DE DISTRIBUIÇÃO DO CAPITAL */}
            <div className="mt-5 pt-5 border-t border-slate-100">
              <div className="flex items-center justify-between text-[11px] text-slate-600 mb-2">
                <span>Distribuição do Capital em Estoque:</span>
                <span className="text-rose-700 font-bold">
                  {summary.percentual_parado}% do estoque sem rotatividade há +90d
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                <div 
                  style={{ width: `${(summary.em_giro_rapido / summary.valor_total_estoque) * 100}%` }} 
                  className="bg-emerald-500 h-full" 
                  title="Giro Rápido"
                />
                <div 
                  style={{ width: `${(summary.giro_medio / summary.valor_total_estoque) * 100}%` }} 
                  className="bg-blue-500 h-full" 
                  title="Giro Médio"
                />
                <div 
                  style={{ width: `${(summary.baixo_giro / summary.valor_total_estoque) * 100}%` }} 
                  className="bg-amber-500 h-full" 
                  title="Baixo Giro"
                />
                <div 
                  style={{ width: `${(summary.parado_mais_90d / summary.valor_total_estoque) * 100}%` }} 
                  className="bg-rose-500 h-full" 
                  title="Parado (+90d)"
                />
              </div>
            </div>
          </div>
        )}

        {/* BARRA DE FILTROS */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider mr-1 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Filtrar Por:
            </span>
            <button
              onClick={handleShowAllClick}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                !onlyStagnant && velocityFilter === 'TODOS'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Todos os Itens
            </button>
            <button
              onClick={handleShowStagnantClick}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                onlyStagnant
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-slate-100 border border-slate-200 text-rose-700 hover:bg-slate-200'
              }`}
            >
              <Flame className="w-3.5 h-3.5" /> Parados (+90 dias)
            </button>
            <button
              onClick={() => { setOnlyStagnant(false); setVelocityFilter('BAIXO'); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                !onlyStagnant && velocityFilter === 'BAIXO'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 border border-slate-200 text-amber-700 hover:bg-slate-200'
              }`}
            >
              Baixo Giro
            </button>
            <button
              onClick={() => { setOnlyStagnant(false); setVelocityFilter('RAPIDO'); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                !onlyStagnant && velocityFilter === 'RAPIDO'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 border border-slate-200 text-emerald-700 hover:bg-slate-200'
              }`}
            >
              Giro Rápido
            </button>
          </div>

          <div className="relative min-w-[260px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadData()}
              placeholder="Buscar por produto, SKU..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
            />
          </div>
        </div>

        {/* TABELA DE PRODUTOS PARADOS COM SUGESTÕES DE AÇÃO */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          {loading ? (
            <div className="py-16 text-center text-slate-500 flex items-center justify-center gap-2 text-xs">
              <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
              Calculando histórico de vendas e capital retido...
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-xs">
              Nenhum produto encontrado para o filtro selecionado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[10px] border-b border-slate-200 font-semibold">
                    <th className="py-3 px-4">Produto & SKU</th>
                    <th className="py-3 px-3 text-center">Estoque Físico</th>
                    <th className="py-3 px-3 text-right">Custo Unitário</th>
                    <th className="py-3 px-3 text-right">Capital Parado</th>
                    <th className="py-3 px-3 text-center">Dias sem Venda</th>
                    <th className="py-3 px-3 text-center">Status de Giro</th>
                    <th className="py-3 px-4">Ação Comercial Recomendada</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {items.map((item) => {
                    const isParado = item.velocidade_giro === 'PARADO_CRITICO';
                    const isBaixo = item.velocidade_giro === 'BAIXO';
                    const isRapido = item.velocidade_giro === 'RAPIDO';

                    return (
                      <tr key={item.product_id} className="hover:bg-slate-50/70 transition-colors">
                        {/* PRODUTO */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 text-xs block">
                            {item.nome}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                            <span className="font-mono">{item.sku}</span>
                            <span>•</span>
                            <span>{item.categoria_nome}</span>
                          </div>
                        </td>

                        {/* ESTOQUE */}
                        <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-900">
                          {item.estoque_atual} <span className="text-[10px] text-slate-500">{item.unidade}</span>
                        </td>

                        {/* CUSTO */}
                        <td className="py-3.5 px-3 text-right font-mono text-slate-700">
                          R$ {item.custo_unitario.toFixed(2)}
                        </td>

                        {/* CAPITAL PRESO (R$) */}
                        <td className="py-3.5 px-3 text-right font-mono font-bold text-sm text-slate-900">
                          <span className={isParado ? 'text-rose-600' : isBaixo ? 'text-amber-700' : 'text-slate-800'}>
                            R$ {item.valor_total_custo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </td>

                        {/* DIAS SEM VENDA */}
                        <td className="py-3.5 px-3 text-center">
                          <div className={`inline-flex items-center px-2 py-0.5 rounded font-mono font-semibold text-xs ${
                            isParado 
                              ? 'bg-rose-50 text-rose-700 border border-rose-200' 
                              : isBaixo 
                              ? 'bg-amber-50 text-amber-700 border border-amber-200' 
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {item.dias_sem_venda === 999 ? '> 180' : `${item.dias_sem_venda} dias`}
                          </div>
                        </td>

                        {/* STATUS DE GIRO */}
                        <td className="py-3.5 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            isParado
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : isBaixo
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : isRapido
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}>
                            {item.faixa_giro_label}
                          </span>
                        </td>

                        {/* AÇÃO COMERCIAL RECOMENDADA */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-xs text-slate-700">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>{item.sugestao_desova}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
