'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Search, 
  RefreshCw, 
  SlidersHorizontal, 
  ArrowRight, 
  Smartphone, 
  TrendingDown, 
  TrendingUp, 
  Boxes, 
  Clock, 
  User, 
  History, 
  Check, 
  X, 
  Filter, 
  AlertCircle,
  Package,
  Layers,
  Sparkles,
  Barcode
} from 'lucide-react';
import { StockReliabilitySummary, StockReliabilityItem } from '@/lib/db/types';
import { ProductTimelineModal } from '@/components/estoque/ProductTimelineModal';

export default function StockReliabilityPage() {
  const [summary, setSummary] = useState<StockReliabilitySummary | null>(null);
  const [items, setItems] = useState<StockReliabilityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filtros
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'DIVERGENTES' | 'FALTA' | 'SOBRA' | 'PENDENTES' | 'CONCILIADOS'>('TODOS');
  const [sortFilter, setSortFilter] = useState('divergencia_desc');

  // Modal de Conciliação Rápida
  const [reconcilingItem, setReconcilingItem] = useState<StockReliabilityItem | null>(null);
  const [realQuantityInput, setRealQuantityInput] = useState<string>('');
  const [reconcileReason, setReconcileReason] = useState<string>('Correção de saldo pós-conferência física no armazém');
  const [submittingReconcile, setSubmittingReconcile] = useState(false);

  // Modal de Extrato / Linha do Tempo
  const [timelineProductId, setTimelineProductId] = useState<string | null>(null);

  // Mensagens de Feedback
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'TODOS') params.set('status', statusFilter);
      if (sortFilter) params.set('sort', sortFilter);

      const res = await fetch(`/api/estoque/confiabilidade?${params.toString()}`);
      if (!res.ok) throw new Error('Falha ao carregar dados de confiabilidade');
      const data = await res.json();
      setSummary(data.summary);
      setItems(data.items || []);
    } catch (err: any) {
      setToastMessage({ type: 'error', text: err.message || 'Erro ao carregar dados' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, sortFilter]);

  // Debounce para busca
  useEffect(() => {
    const handler = setTimeout(() => {
      loadData();
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Disparar Missão de Recontagem para o Coletor Celular
  const handleCreateRecheckMission = async (targetProductIds?: string[]) => {
    try {
      const res = await fetch('/api/estoque/confiabilidade/solicitar-recontagem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_ids: targetProductIds,
          nome: targetProductIds?.length === 1 
            ? `Recontagem Expressa — Produto ${targetProductIds[0]}`
            : `Missão Confiabilidade — ${new Date().toLocaleDateString('pt-BR')}`
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao criar missão');

      setToastMessage({ 
        type: 'success', 
        text: `Missão de recontagem enviada para o Coletor Celular (/operador)!` 
      });
      loadData(true);
    } catch (err: any) {
      setToastMessage({ type: 'error', text: err.message });
    }
  };

  // Submeter Conciliação Imediata
  const handleConfirmReconcile = async () => {
    if (!reconcilingItem) return;
    const qtd = Number(realQuantityInput);
    if (isNaN(qtd) || qtd < 0) {
      setToastMessage({ type: 'error', text: 'Informe uma quantidade física válida (maior ou igual a zero).' });
      return;
    }
    if (!reconcileReason.trim()) {
      setToastMessage({ type: 'error', text: 'A justificativa é obrigatória para a auditoria de estoque.' });
      return;
    }

    try {
      setSubmittingReconcile(true);
      const res = await fetch('/api/estoque/confiabilidade/conciliar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: reconcilingItem.product_id,
          quantidade_real: qtd,
          motivo: reconcileReason.trim(),
          warehouse_id: reconcilingItem.warehouse_id,
          location_id: reconcilingItem.location_id
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao conciliar estoque');

      setToastMessage({ 
        type: 'success', 
        text: `Estoque de "${reconcilingItem.nome}" conciliado com sucesso para ${qtd} ${reconcilingItem.unidade}!` 
      });
      setReconcilingItem(null);
      loadData(true);
    } catch (err: any) {
      setToastMessage({ type: 'error', text: err.message });
    } finally {
      setSubmittingReconcile(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  };

  return (
    <AppLayout requiredPermission="STOCK_VIEW" requiredModule="estoque">
      <div className="space-y-3.5">
        {/* Toast Notifier */}
        {toastMessage && (
          <div 
            className={`p-4 rounded-xl text-sm flex items-center justify-between border shadow-lg animate-in fade-in slide-in-from-top-2 ${
              toastMessage.type === 'success' 
                ? 'bg-emerald-900/90 border-emerald-600 text-emerald-100' 
                : 'bg-rose-900/90 border-rose-600 text-rose-100'
            }`}
          >
            <div className="flex items-center gap-2">
              {toastMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertTriangle className="w-5 h-5 text-rose-400" />}
              <span>{toastMessage.text}</span>
            </div>
            <button onClick={() => setToastMessage(null)} className="p-1 hover:opacity-80">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Header Principal */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Garantia de Integridade e Verdade Operacional</span>
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mt-1 flex items-center gap-2.5">
              <span>Central de Confiabilidade do Estoque</span>
            </h1>
            <p className="text-sm text-slate-500 mt-1 max-w-3xl">
              Elimine o risco de vender mercadorias que não existem fisicamente. Compare o saldo do sistema com as contagens reais do galpão, identifique divergências e audite qualquer alteração.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium rounded-lg text-xs transition shadow-2xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
              <span>Atualizar</span>
            </button>

            <button
              onClick={() => handleCreateRecheckMission()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] text-white font-bold rounded-lg text-xs shadow-md shadow-orange-500/20 transition cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>Enviar Recontagem ao Coletor Celular</span>
            </button>
          </div>
        </div>

        {/* HERO CARDS: Confiabilidade do Estoque (Exatamente como o exemplo requisitado) */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Precisão Atual */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Precisão do Estoque
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                  summary.precisao_atual_percent >= 98
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : summary.precisao_atual_percent >= 95
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}>
                  {summary.precisao_atual_percent >= 98 ? 'Excelente' : summary.precisao_atual_percent >= 95 ? 'Normal' : 'Atenção Crítica'}
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-xl sm:text-4xl font-black text-slate-900 tracking-tight font-mono">
                  {summary.precisao_atual_percent.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
                </span>
                <span className="text-xs text-slate-400 font-medium">taxa de acurácia</span>
              </div>
              {/* Barra de Progresso Visual */}
              <div className="mt-4 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 ${
                    summary.precisao_atual_percent >= 98 
                      ? 'bg-emerald-500' 
                      : summary.precisao_atual_percent >= 95 
                      ? 'bg-blue-500' 
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.min(100, summary.precisao_atual_percent)}%` }}
                />
              </div>
            </div>

            {/* Card 2: Produtos Cadastrados */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Produtos Cadastrados
                </span>
                <Package className="w-4 h-4 text-slate-400" />
              </div>
              <div className="mt-3">
                <span className="text-xl sm:text-4xl font-black text-slate-900 tracking-tight font-mono">
                  {summary.produtos_cadastrados.toLocaleString('pt-BR')}
                </span>
                <p className="text-xs text-slate-400 mt-1">
                  Ativos no catálogo geral
                </p>
              </div>
              <div className="mt-3 text-xs text-slate-500 flex items-center gap-1.5 font-medium">
                <span>Total em estoque: <strong>{formatCurrency(summary.valor_total_estoque_sistema)}</strong></span>
              </div>
            </div>

            {/* Card 3: Produtos Conferidos */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Produtos Conferidos
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="mt-3">
                <span className="text-xl sm:text-4xl font-black text-emerald-600 tracking-tight font-mono">
                  {summary.produtos_conferidos.toLocaleString('pt-BR')}
                </span>
                <p className="text-xs text-slate-400 mt-1">
                  Com contagem física registrada
                </p>
              </div>
              <div className="mt-3 text-xs text-emerald-700 bg-emerald-50 rounded-lg px-2 py-1 font-medium inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>{summary.produtos_conciliados} batendo 100% com o físico</span>
              </div>
            </div>

            {/* Card 4: Divergências Detectadas */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Divergências
                </span>
                <AlertTriangle className="w-4 h-4 text-rose-500" />
              </div>
              <div className="mt-3">
                <span className={`text-xl sm:text-4xl font-black tracking-tight font-mono ${
                  summary.produtos_divergentes > 0 ? 'text-rose-600' : 'text-slate-900'
                }`}>
                  {summary.produtos_divergentes.toLocaleString('pt-BR')}
                </span>
                <p className="text-xs text-slate-400 mt-1">
                  Itens com físico ≠ sistema
                </p>
              </div>
              <div className="mt-3 text-xs text-rose-700 bg-rose-50 rounded-lg px-2 py-1 font-medium inline-flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5" />
                <span>Risco Venda sem Estoque: <strong>{formatCurrency(summary.valor_faltas_em_risco)}</strong></span>
              </div>
            </div>
          </div>
        )}

        {/* BANNER DE ALERTA OPERACIONAL (Conforme o exemplo do usuário: ⚠ 87 produtos precisam de conferência) */}
        {summary && (summary.produtos_divergentes > 0 || summary.produtos_pendentes_conferencia > 0) && (
          <div className="p-4 sm:p-3.5 rounded-2xl bg-amber-500/10 border-2 border-amber-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-amber-950 text-base flex items-center gap-2">
                  <span>{summary.alerta_destaque}</span>
                </h3>
                <p className="text-xs text-amber-800 mt-0.5">
                  Evite atrasos e cancelamentos de pedidos em marketplaces e lojas virtuais. Dispare uma missão de conferência por celular para a equipe de galpão.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setStatusFilter('DIVERGENTES')}
                className="px-3.5 py-2 bg-white hover:bg-amber-100/50 border border-amber-300 text-amber-900 font-bold rounded-lg text-xs transition"
              >
                Filtrar Divergentes ({summary.produtos_divergentes})
              </button>
              <button
                onClick={() => handleCreateRecheckMission()}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-extrabold rounded-lg text-xs transition flex items-center gap-1.5 shadow-xs"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Gerar Missão no Celular</span>
              </button>
            </div>
          </div>
        )}

        {/* BARRA DE FILTROS E PESQUISA */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
            {/* Input de busca */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por Nome do Produto, SKU ou Código de Barras..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Ordenação */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Ordenar por:</span>
              <select
                value={sortFilter}
                onChange={(e) => setSortFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="divergencia_desc">Maior Divergência Absoluta</option>
                <option value="impacto_desc">Maior Impacto Financeiro (R$)</option>
                <option value="dias_desc">Mais Tempo sem Contagem</option>
                <option value="nome_asc">Nome do Produto (A-Z)</option>
              </select>
            </div>
          </div>

          {/* Abas de Status com Contadores */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
            <button
              onClick={() => setStatusFilter('TODOS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                statusFilter === 'TODOS'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              <span>Todos</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-700 text-white font-mono">
                {summary?.produtos_cadastrados || 0}
              </span>
            </button>

            <button
              onClick={() => setStatusFilter('DIVERGENTES')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                statusFilter === 'DIVERGENTES'
                  ? 'bg-rose-600 text-white'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Divergências</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                statusFilter === 'DIVERGENTES' ? 'bg-rose-800 text-white' : 'bg-rose-200 text-rose-800'
              }`}>
                {summary?.produtos_divergentes || 0}
              </span>
            </button>

            <button
              onClick={() => setStatusFilter('FALTA')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                statusFilter === 'FALTA'
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
              <span>Falta Física (Risco Venda)</span>
            </button>

            <button
              onClick={() => setStatusFilter('SOBRA')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                statusFilter === 'SOBRA'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 text-blue-500" />
              <span>Sobra Física</span>
            </button>

            <button
              onClick={() => setStatusFilter('PENDENTES')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                statusFilter === 'PENDENTES'
                  ? 'bg-amber-600 text-white'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Pendentes de Conferência</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                statusFilter === 'PENDENTES' ? 'bg-amber-800 text-white' : 'bg-amber-200 text-amber-800'
              }`}>
                {summary?.produtos_pendentes_conferencia || 0}
              </span>
            </button>

            <button
              onClick={() => setStatusFilter('CONCILIADOS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                statusFilter === 'CONCILIADOS'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>100% Conciliados</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                statusFilter === 'CONCILIADOS' ? 'bg-emerald-800 text-white' : 'bg-emerald-200 text-emerald-800'
              }`}>
                {summary?.produtos_conciliados || 0}
              </span>
            </button>
          </div>
        </div>

        {/* TABELA PRINCIPAL DE CONFIABILIDADE */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <span className="text-xs text-slate-400 mt-2 block font-medium">
                Carregando conciliação do estoque...
              </span>
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">Nenhum produto encontrado neste filtro</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Não há itens que atendam aos critérios selecionados. Altere os filtros ou realize novas contagens físicas.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Produto & SKU</th>
                    <th className="py-3 px-4 text-right">Estoque no Sistema</th>
                    <th className="py-3 px-4 text-right">Estoque Contado</th>
                    <th className="py-3 px-4 text-center">Divergência</th>
                    <th className="py-3 px-4 text-right">Impacto em R$</th>
                    <th className="py-3 px-4">Última Contagem</th>
                    <th className="py-3 px-4">Última Movimentação</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {items.map((item) => {
                    const isFalta = item.divergencia < 0 && item.estoque_contado !== null;
                    const isSobra = item.divergencia > 0 && item.estoque_contado !== null;
                    const isZero = item.divergencia === 0 && item.estoque_contado !== null;

                    return (
                      <tr 
                        key={item.product_id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isFalta ? 'bg-rose-50/20' : isSobra ? 'bg-blue-50/15' : ''
                        }`}
                      >
                        {/* Produto & SKU */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 leading-snug">{item.nome}</div>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 font-mono">
                            <span className="text-slate-600 font-semibold">{item.sku}</span>
                            {item.codigo_barras && <span>• EAN: {item.codigo_barras}</span>}
                            <span>• {item.categoria_nome}</span>
                          </div>
                        </td>

                        {/* Estoque Sistema */}
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-800 text-sm">
                          {item.estoque_sistema.toLocaleString('pt-BR')} <span className="text-[10px] text-slate-400 font-normal">{item.unidade}</span>
                        </td>

                        {/* Estoque Contado (Físico) */}
                        <td className="py-3.5 px-4 text-right font-mono">
                          {item.estoque_contado !== null ? (
                            <span className="font-extrabold text-slate-900 text-sm">
                              {item.estoque_contado.toLocaleString('pt-BR')} <span className="text-[10px] text-slate-400 font-normal">{item.unidade}</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                              Não contado
                            </span>
                          )}
                        </td>

                        {/* Divergência com Badge Claro */}
                        <td className="py-3.5 px-4 text-center">
                          {item.estoque_contado === null ? (
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                              Pendente
                            </span>
                          ) : isZero ? (
                            <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              Batendo (0)
                            </span>
                          ) : isFalta ? (
                            <span className="text-[11px] font-black text-rose-700 bg-rose-100 border border-rose-300 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                              <TrendingDown className="w-3 h-3" />
                              {item.divergencia} {item.unidade} (Falta)
                            </span>
                          ) : (
                            <span className="text-[11px] font-black text-blue-700 bg-blue-100 border border-blue-300 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                              <TrendingUp className="w-3 h-3" />
                              +{item.divergencia} {item.unidade} (Sobra)
                            </span>
                          )}
                        </td>

                        {/* Impacto em R$ */}
                        <td className="py-3.5 px-4 text-right font-mono">
                          {item.impacto_financeiro > 0 ? (
                            <span className={`font-bold ${isFalta ? 'text-rose-600' : 'text-blue-600'}`}>
                              {formatCurrency(item.impacto_financeiro)}
                            </span>
                          ) : (
                            <span className="text-slate-400">R$ 0,00</span>
                          )}
                        </td>

                        {/* Última Contagem */}
                        <td className="py-3.5 px-4">
                          {item.ultima_contagem_data ? (
                            <div>
                              <span className="text-slate-800 font-medium">
                                {new Date(item.ultima_contagem_data).toLocaleDateString('pt-BR')}
                              </span>
                              <div className="text-[10px] text-slate-400">
                                {item.dias_sem_contagem === 0 
                                  ? 'Hoje' 
                                  : `Há ${item.dias_sem_contagem} dia${item.dias_sem_contagem > 1 ? 's' : ''}`}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px] italic">Nunca contado</span>
                          )}
                        </td>

                        {/* Última Movimentação: Quem e Motivo */}
                        <td className="py-3.5 px-4">
                          {item.ultima_movimentacao_data ? (
                            <div>
                              <div className="flex items-center gap-1.5 font-medium text-slate-800">
                                <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                  item.ultima_movimentacao_tipo?.includes('ENTRADA') ? 'bg-emerald-100 text-emerald-800' :
                                  item.ultima_movimentacao_tipo?.includes('SAIDA') ? 'bg-rose-100 text-rose-800' :
                                  'bg-slate-100 text-slate-700'
                                }`}>
                                  {item.ultima_movimentacao_tipo}
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  por <strong>{item.ultima_movimentacao_usuario || 'Sistema'}</strong>
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 truncate max-w-xs mt-0.5" title={item.ultima_movimentacao_motivo}>
                                {item.ultima_movimentacao_motivo || 'Sem observação'}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px] italic">Sem movimentação</span>
                          )}
                        </td>

                        {/* Ações */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Botão Conciliar */}
                            <button
                              onClick={() => {
                                setReconcilingItem(item);
                                setRealQuantityInput(
                                  item.estoque_contado !== null 
                                    ? String(item.estoque_contado) 
                                    : String(item.estoque_sistema)
                                );
                                setReconcileReason(
                                  item.divergencia !== 0 && item.estoque_contado !== null
                                    ? `Conciliação de divergência física: apurado ${item.estoque_contado} un no armazém`
                                    : 'Ajuste e validação física de inventário'
                                );
                              }}
                              className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold rounded-lg text-xs transition inline-flex items-center gap-1"
                              title="Ajustar o sistema para bater com a contagem real"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Conciliar</span>
                            </button>

                            {/* Botão Ver Extrato */}
                            <button
                              onClick={() => setTimelineProductId(item.product_id)}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs transition inline-flex items-center gap-1"
                              title="Ver histórico auditável detalhado deste produto"
                            >
                              <History className="w-3.5 h-3.5 text-slate-500" />
                              <span>Extrato</span>
                            </button>

                            {/* Botão Recontar Express */}
                            <button
                              onClick={() => handleCreateRecheckMission([item.product_id])}
                              className="p-1 hover:bg-orange-50 text-slate-400 hover:text-orange-600 rounded-lg transition"
                              title="Disparar ordem de recontagem para este item no celular"
                            >
                              <Smartphone className="w-3.5 h-3.5" />
                            </button>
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

        {/* MODAL DE CONCILIAÇÃO RÁPIDA DE ESTOQUE */}
        {reconcilingItem && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-4 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Check className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">Conciliação Imediata de Estoque</h3>
                    <span className="text-[11px] text-slate-500">Iguale o sistema à realidade física do armazém</span>
                  </div>
                </div>
                <button
                  onClick={() => setReconcilingItem(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 space-y-4">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="font-bold text-slate-900 text-sm">{reconcilingItem.nome}</div>
                  <div className="text-xs text-slate-500 font-mono mt-0.5">
                    SKU: {reconcilingItem.sku} • Categoria: {reconcilingItem.categoria_nome}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                    <span className="text-[10px] font-bold text-blue-700 uppercase">Saldo no Sistema</span>
                    <div className="text-xl font-black text-blue-900 mt-0.5 font-mono">
                      {reconcilingItem.estoque_sistema} {reconcilingItem.unidade}
                    </div>
                  </div>

                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">Último Físico Contado</span>
                    <div className="text-xl font-black text-emerald-900 mt-0.5 font-mono">
                      {reconcilingItem.estoque_contado !== null ? `${reconcilingItem.estoque_contado} ${reconcilingItem.unidade}` : 'Pendente'}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Novo Saldo Físico Real a Consolidar ({reconcilingItem.unidade}):
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={realQuantityInput}
                    onChange={(e) => setRealQuantityInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 text-sm font-mono font-bold focus:outline-none focus:border-emerald-500"
                    placeholder="Ex: 29"
                  />
                  {realQuantityInput !== '' && !isNaN(Number(realQuantityInput)) && (
                    <div className="mt-1.5 text-xs text-slate-500">
                      Variação apurada:{' '}
                      <strong className={
                        Number(realQuantityInput) - reconcilingItem.estoque_sistema < 0
                          ? 'text-rose-600'
                          : Number(realQuantityInput) - reconcilingItem.estoque_sistema > 0
                          ? 'text-blue-600'
                          : 'text-emerald-600'
                      }>
                        {Number(realQuantityInput) - reconcilingItem.estoque_sistema > 0 ? '+' : ''}
                        {Number(realQuantityInput) - reconcilingItem.estoque_sistema} {reconcilingItem.unidade}
                      </strong>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Justificativa da Conciliação (Auditoria Obrigatória):
                  </label>
                  <textarea
                    rows={2}
                    value={reconcileReason}
                    onChange={(e) => setReconcileReason(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                    placeholder="Ex: Ajuste após conferência cega na prateleira B-04..."
                  />
                </div>
              </div>

              <div className="px-4 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  onClick={() => setReconcilingItem(null)}
                  disabled={submittingReconcile}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmReconcile}
                  disabled={submittingReconcile}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                >
                  {submittingReconcile ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Gravando Ajuste Auditado...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Confirmar Conciliação</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Extrato / Linha do Tempo Auditável do Produto */}
        {timelineProductId && (
          <ProductTimelineModal
            productId={timelineProductId}
            onClose={() => setTimelineProductId(null)}
          />
        )}
      </div>
    </AppLayout>
  );
}
