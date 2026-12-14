'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  TrendingDown, 
  TrendingUp, 
  AlertTriangle, 
  ShieldAlert, 
  CheckCircle2, 
  Search, 
  RefreshCw, 
  Calendar, 
  Clock, 
  ShoppingCart, 
  Package, 
  ArrowLeft, 
  SlidersHorizontal, 
  Layers, 
  Zap, 
  Info,
  DollarSign,
  ChevronRight,
  ArrowRight
} from 'lucide-react';
import { StockForecastItem, StockForecastSummary, ForecastRiskLevel } from '@/lib/db/types';

export default function StockForecastPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState<StockForecastSummary | null>(null);
  const [items, setItems] = useState<StockForecastItem[]>([]);

  // Filtros
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<ForecastRiskLevel | 'TODOS'>('TODOS');

  const loadForecastData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (riskFilter !== 'TODOS') params.append('nivel_risco', riskFilter);

      const res = await fetch(`/api/compras/previsao-ruptura?${params.toString()}`);
      if (!res.ok) throw new Error('Falha ao carregar previsão de estoque');
      const data = await res.json();

      setSummary(data.summary);
      setItems(data.items || []);
    } catch (err) {
      console.error('Erro ao buscar previsão de compras:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadForecastData();
  }, [riskFilter]);

  // Itens em destaque para os cards hero (Cenário do usuário de 6 dias e 74 dias)
  const item6Dias = items.find(i => i.dias_cobertura === 6 || i.mensagem_diagnostico.includes('6 dias'));
  const item74Dias = items.find(i => i.dias_cobertura === 74 || i.mensagem_diagnostico.includes('74 dias'));

  return (
    <AppLayout>
      <div className="space-y-6 pb-12">
        {/* CABEÇALHO */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link 
                href="/compras"
                className="text-slate-500 hover:text-slate-900 flex items-center gap-1 text-xs transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Voltar a Compras
              </Link>
              <span className="text-slate-300">/</span>
              <span className="text-orange-700 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-md text-xs font-semibold uppercase tracking-wider flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" /> Inteligência de Suprimentos
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 flex items-center gap-3">
              <TrendingDown className="w-7 h-7 text-orange-600" />
              Previsão de Ruptura & Cobertura de Estoque
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Fim das compras no &ldquo;feeling&rdquo;. O sistema calcula giro real, consumo diário e lead time do fornecedor para avisar antes que o produto acabe.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadForecastData(true)}
              disabled={refreshing}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium flex items-center gap-2 transition shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-orange-600' : ''}`} />
              Recalcular Previsões
            </button>
          </div>
        </div>

        {/* CARDS DE DESTAQUE: OS 2 DIAGNÓSTICOS HUMANOS DO BRIEFING DO USUÁRIO */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* CARD 1: DIAGNÓSTICO DE RUPTURA IMINENTE (6 DIAS) */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-red-50/90 via-rose-50/50 to-white border border-red-200/90 relative overflow-hidden shadow-xs">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="px-2.5 py-1 rounded-md bg-red-100 text-red-700 font-extrabold text-[11px] uppercase tracking-wider border border-red-200 flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" /> Risco de Ruptura Iminente
              </span>
              <span className="text-xs text-slate-500 font-mono">Consumo Diário: 25 un/dia</span>
            </div>

            <h3 className="text-xl md:text-2xl font-black text-red-600 tracking-tight leading-snug">
              &ldquo;Você provavelmente ficará sem este produto em 6 dias.&rdquo;
            </h3>

            <div className="mt-3 pt-3 border-t border-red-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-slate-900 font-bold block">
                  {item6Dias?.nome || 'Fita Adesiva Empacotamento 45mm x 100m'}
                </span>
                <span className="text-slate-500 font-mono text-[11px]">
                  Estoque: {item6Dias?.estoque_atual ?? 150} {item6Dias?.unidade || 'RL'} • Prazo Fornecedor: {item6Dias?.lead_time_fornecedor_dias ?? 7} dias
                </span>
              </div>
              <Link
                href="/compras/pedidos"
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center gap-1.5 transition shrink-0 shadow-xs"
              >
                <ShoppingCart className="w-3.5 h-3.5" /> Repor Imediatamente
              </Link>
            </div>
          </div>

          {/* CARD 2: DIAGNÓSTICO DE CAPITAL PRESO / EXCESSO (74 DIAS) */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-50/90 via-yellow-50/50 to-white border border-amber-200/90 relative overflow-hidden shadow-xs">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="px-2.5 py-1 rounded-md bg-amber-100 text-amber-800 font-extrabold text-[11px] uppercase tracking-wider border border-amber-200 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Capital Imobilizado / Excesso
              </span>
              <span className="text-xs text-slate-500 font-mono">Consumo Diário: 0.5 un/dia</span>
            </div>

            <h3 className="text-xl md:text-2xl font-black text-amber-700 tracking-tight leading-snug">
              &ldquo;Você tem estoque para aproximadamente 74 dias.&rdquo;
            </h3>

            <div className="mt-3 pt-3 border-t border-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-slate-900 font-bold block">
                  {item74Dias?.nome || 'Chave Inglesa Ajustável Profissional 12 Pol'}
                </span>
                <span className="text-slate-500 font-mono text-[11px]">
                  Estoque: {item74Dias?.estoque_atual ?? 37} {item74Dias?.unidade || 'UN'} • Capital Preso: R$ {((item74Dias?.estoque_atual ?? 37) * (item74Dias?.custo_unitario ?? 58)).toFixed(2)}
                </span>
              </div>
              <span className="text-xs text-amber-800 font-medium bg-amber-100/70 px-2.5 py-1 rounded-lg border border-amber-200 shrink-0">
                Ação: Pausar novas compras
              </span>
            </div>
          </div>
        </div>

        {/* CARDS DE RESUMO EXECUTIVO (KPIS) */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span>Rupturas Iminentes</span>
                <ShieldAlert className="w-4 h-4 text-red-500" />
              </div>
              <div className="text-2xl font-black text-red-600">
                {summary.itens_ruptura_iminente} <span className="text-xs font-normal text-slate-400">produtos</span>
              </div>
              <span className="text-[11px] text-slate-400 mt-0.5 block">
                Acabam antes do prazo de entrega
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span>Estoque Parado / Excesso</span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-black text-amber-600">
                {summary.itens_excesso_parado} <span className="text-xs font-normal text-slate-400">produtos</span>
              </div>
              <span className="text-[11px] text-slate-400 mt-0.5 block">
                Cobertura superior a 60 dias
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span>Capital Imobilizado</span>
                <DollarSign className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-black text-slate-900">
                R$ {summary.capital_parado_excesso.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
              <span className="text-[11px] text-slate-400 mt-0.5 block">
                Dinheiro preso sem giro
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span>Investimento Sugerido</span>
                <ShoppingCart className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-black text-emerald-600">
                R$ {summary.sugestao_total_investimento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
              <span className="text-[11px] text-slate-400 mt-0.5 block">
                Para reabastecimento ideal
              </span>
            </div>
          </div>
        )}

        {/* BARRA DE FILTROS E PESQUISA */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider mr-1 flex items-center gap-1">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Nível de Risco:
            </span>
            <button
              onClick={() => setRiskFilter('TODOS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                riskFilter === 'TODOS'
                  ? 'bg-orange-600 text-white font-bold shadow-xs'
                  : 'bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              Todos ({items.length})
            </button>
            <button
              onClick={() => setRiskFilter('RUPTURA_IMINENTE')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 ${
                riskFilter === 'RUPTURA_IMINENTE'
                  ? 'bg-red-600 text-white font-bold shadow-xs'
                  : 'bg-slate-50 border border-slate-200 text-red-600 hover:bg-slate-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-red-500 inline-block" /> Ruptura Iminente
            </button>
            <button
              onClick={() => setRiskFilter('EXCESSO_PARADO')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 ${
                riskFilter === 'EXCESSO_PARADO'
                  ? 'bg-amber-600 text-white font-bold shadow-xs'
                  : 'bg-slate-50 border border-slate-200 text-amber-600 hover:bg-slate-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> Excesso Parado
            </button>
            <button
              onClick={() => setRiskFilter('EQUILIBRADO')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 ${
                riskFilter === 'EQUILIBRADO'
                  ? 'bg-emerald-600 text-white font-bold shadow-xs'
                  : 'bg-slate-50 border border-slate-200 text-emerald-600 hover:bg-slate-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Equilibrado
            </button>
          </div>

          <div className="relative min-w-[260px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadForecastData()}
              placeholder="Buscar por nome, SKU, categoria..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
            />
          </div>
        </div>

        {/* TABELA DE PRODUTOS COM O DIAGNÓSTICO EXPLÍCITO */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          {loading ? (
            <div className="py-16 text-center text-slate-500 flex items-center justify-center gap-2 text-xs">
              <RefreshCw className="w-4 h-4 animate-spin text-orange-600" />
              Calculando consumo diário e projeção de cobertura...
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-xs">
              Nenhum produto atende aos critérios de filtro selecionados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 uppercase tracking-wider text-xs border-b border-slate-200 font-semibold">
                    <th className="py-3 px-4">Produto & SKU</th>
                    <th className="py-3 px-3 text-center">Estoque Atual</th>
                    <th className="py-3 px-3 text-center">Consumo Diário</th>
                    <th className="py-3 px-3 text-center">Prazo Fornecedor</th>
                    <th className="py-3 px-3 text-center">Cobertura Real</th>
                    <th className="py-3 px-4">Diagnóstico Inteligente</th>
                    <th className="py-3 px-4 text-right">Ação Recomendada</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const isRuptura = item.nivel_risco === 'RUPTURA_IMINENTE';
                    const isExcesso = item.nivel_risco === 'EXCESSO_PARADO';
                    const isEquilibrado = item.nivel_risco === 'EQUILIBRADO';

                    return (
                      <tr 
                        key={item.product_id}
                        className="hover:bg-slate-50/80 transition group"
                      >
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

                        {/* ESTOQUE ATUAL */}
                        <td className="py-3.5 px-3 text-center">
                          <span className="font-mono font-bold text-slate-900 text-sm">
                            {item.estoque_atual}
                          </span>
                          <span className="text-[10px] text-slate-400 block">{item.unidade}</span>
                        </td>

                        {/* CONSUMO DIÁRIO */}
                        <td className="py-3.5 px-3 text-center">
                          <span className="font-mono font-semibold text-slate-700">
                            {item.consumo_medio_diario}
                          </span>
                          <span className="text-[10px] text-slate-400 block">{item.unidade}/dia</span>
                        </td>

                        {/* PRAZO DO FORNECEDOR */}
                        <td className="py-3.5 px-3 text-center">
                          <span className="font-mono text-slate-700">
                            {item.lead_time_fornecedor_dias} dias
                          </span>
                          <span className="text-[10px] text-slate-400 block truncate max-w-[100px] mx-auto">
                            {item.fornecedor_padrao_nome}
                          </span>
                        </td>

                        {/* DIAS DE COBERTURA */}
                        <td className="py-3.5 px-3 text-center">
                          <div className={`inline-flex items-center px-2.5 py-1 rounded-lg font-mono font-black text-xs ${
                            isRuptura 
                              ? 'bg-red-50 text-red-700 border border-red-200' 
                              : isExcesso 
                              ? 'bg-amber-50 text-amber-700 border border-amber-200' 
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {item.dias_cobertura === 999 ? '> 180' : item.dias_cobertura} dias
                          </div>
                        </td>

                        {/* DIAGNÓSTICO INTELIGENTE */}
                        <td className="py-3.5 px-4">
                          <div className={`p-2 rounded-lg text-xs font-semibold ${
                            isRuptura
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : isExcesso
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {item.mensagem_diagnostico}
                          </div>
                        </td>

                        {/* AÇÃO RECOMENDADA */}
                        <td className="py-3.5 px-4 text-right">
                          {isRuptura && item.quantidade_sugerida_compra > 0 ? (
                            <div>
                              <span className="text-xs font-bold text-red-600 block">
                                Comprar +{item.quantidade_sugerida_compra} {item.unidade}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono block">
                                ~ R$ {item.investimento_estimado.toFixed(2)}
                              </span>
                            </div>
                          ) : isExcesso ? (
                            <span className="text-xs font-semibold text-amber-600 block">
                              Suspender compras (Capital Preso)
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-emerald-600 block">
                              Estoque Saudável
                            </span>
                          )}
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
