'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  History, 
  Search, 
  User, 
  Clock, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Filter, 
  RefreshCw, 
  Package, 
  ArrowLeft, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  SlidersHorizontal,
  ChevronRight,
  Shield,
  Layers,
  Sparkles,
  HelpCircle
} from 'lucide-react';
import { MovementAuditCard, Product } from '@/lib/db/types';

export default function StockTraceabilityPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Dados globais
  const [timeline, setTimeline] = useState<MovementAuditCard[]>([]);
  const [operadores, setOperadores] = useState<{ id: string; nome: string; count: number }[]>([]);
  const [produtos, setProdutos] = useState<{ id: string; nome: string; sku: string }[]>([]);
  
  // Filtros
  const [search, setSearch] = useState('');
  const [selectedOperador, setSelectedOperador] = useState<string>('TODOS');
  const [selectedProdutoId, setSelectedProdutoId] = useState<string>('TODOS');
  const [selectedTipo, setSelectedTipo] = useState<string>('TODOS');

  // Modo Foco no Produto (quando seleciona um item específico para ver sua linha do tempo contínua)
  const [productFocus, setProductFocus] = useState<{
    product: Product | null;
    timeline: MovementAuditCard[];
    summary: {
      total_entradas: number;
      total_saidas: number;
      saldo_atual: number;
      operacoes_count: number;
      ultimo_responsavel?: string;
      ultima_movimentacao?: string;
    };
  } | null>(null);
  const [loadingProductFocus, setLoadingProductFocus] = useState(false);

  // Carrega movimentações globais
  const loadGlobalAudit = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (selectedOperador !== 'TODOS') params.append('userId', selectedOperador);
      if (selectedProdutoId !== 'TODOS') params.append('productId', selectedProdutoId);
      if (selectedTipo !== 'TODOS') params.append('tipo', selectedTipo);

      const res = await fetch(`/api/estoque/rastreabilidade?${params.toString()}`);
      if (!res.ok) throw new Error('Falha ao carregar auditoria');
      const data = await res.json();

      setTimeline(data.timeline || []);
      setOperadores(data.operadores || []);
      setProdutos(data.produtos || []);
    } catch (err) {
      console.error('Erro ao buscar auditoria de movimentações:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Carrega linha do tempo isolada de um produto específico
  const loadProductTimeline = async (productId: string) => {
    setLoadingProductFocus(true);
    try {
      const res = await fetch(`/api/estoque/produtos/${productId}/rastreabilidade`);
      if (!res.ok) throw new Error('Falha ao carregar timeline do item');
      const data = await res.json();
      setProductFocus(data);
      setSelectedProdutoId(productId);
    } catch (err) {
      console.error('Erro ao carregar timeline do produto:', err);
    } finally {
      setLoadingProductFocus(false);
    }
  };

  useEffect(() => {
    loadGlobalAudit();
  }, [selectedOperador, selectedProdutoId, selectedTipo]);

  // Ao carregar inicialmente, se houver o produto Parafuso 8mm, seleciona-o como foco de demonstração
  useEffect(() => {
    if (produtos.length > 0 && !productFocus) {
      const parafuso = produtos.find(p => p.nome.toLowerCase().includes('parafuso 8mm'));
      if (parafuso) {
        loadProductTimeline(parafuso.id);
      }
    }
  }, [produtos]);

  const handleSelectDemoParafuso = () => {
    const parafuso = produtos.find(p => p.nome.toLowerCase().includes('parafuso 8mm'));
    if (parafuso) {
      loadProductTimeline(parafuso.id);
    } else {
      loadGlobalAudit(true);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-3.5 pb-5">
        {/* CABEÇALHO */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link 
                href="/estoque"
                className="text-slate-500 hover:text-slate-900 flex items-center gap-1 text-xs transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao Estoque
              </Link>
              <span className="text-slate-300">/</span>
              <span className="text-orange-700 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-md text-xs font-semibold uppercase tracking-wider flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" /> Rastreabilidade & Auditoria
              </span>
            </div>
            <h1 className="text-lg md:text-xl font-extrabold text-slate-900 flex items-center gap-3">
              <History className="w-5 h-5 text-orange-600" />
              Quem Mexeu no Estoque?
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Histórico detalhado, identificação do operador responsável por cada entrada, saída e ajuste em tempo real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSelectDemoParafuso}
              className="px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-xs font-semibold flex items-center gap-1.5 transition shadow-xs"
              title="Carregar exemplo: Parafuso 8mm (150 un ➜ -20 João ➜ -10 Carlos ➜ +50 Marcos = 170 un)"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Exemplo: Parafuso 8mm
            </button>
            <button
              onClick={() => {
                setProductFocus(null);
                setSelectedProdutoId('TODOS');
                loadGlobalAudit(true);
              }}
              disabled={refreshing}
              className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium flex items-center gap-2 transition shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-orange-600' : ''}`} />
              Atualizar
            </button>
          </div>
        </div>

        {/* BOX DE CONTEXTO EXECUTIVO / A DOR */}
        <div className="p-4 rounded-xl bg-gradient-to-r from-orange-50/80 via-amber-50/50 to-white border border-orange-200/90 text-xs text-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-orange-100 border border-orange-200 flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <span className="font-semibold text-slate-900 block">Fim das alterações misteriosas no estoque</span>
              <span>
                Quando o saldo de um item cai de 150 para 123 unidades, você sabe exatamente: <strong>Quem retirou? Que horas? E por qual motivo?</strong>
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-md bg-white text-slate-600 font-mono text-[11px] border border-slate-200 shadow-xs">
              {timeline.length} movimentações auditadas
            </span>
          </div>
        </div>

        {/* SEÇÃO PRINCIPAL COM LAYOUT EM 2 COLUNAS: FILTROS/PRODUTOS E LINHA DO TEMPO */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* COLUNA ESQUERDA: SELEÇÃO RÁPIDA DE PRODUTO & FILTROS POR OPERADOR */}
          <div className="lg:col-span-4 space-y-4">
            {/* CARD SELETOR DE PRODUTOS */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                  <Package className="w-4 h-4 text-orange-600" />
                  Selecione o Produto
                </h3>
                {productFocus && (
                  <button 
                    onClick={() => {
                      setProductFocus(null);
                      setSelectedProdutoId('TODOS');
                    }}
                    className="text-[11px] text-slate-500 hover:text-slate-900 underline"
                  >
                    Ver Todos
                  </button>
                )}
              </div>

              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {produtos.map(p => {
                  const isSelected = productFocus?.product?.id === p.id;
                  const isParafuso = p.nome.toLowerCase().includes('parafuso');
                  return (
                    <button
                      key={p.id}
                      onClick={() => loadProductTimeline(p.id)}
                      className={`w-full text-left p-3 rounded-lg border transition flex items-center justify-between ${
                        isSelected 
                          ? 'bg-orange-50 border-orange-300 text-slate-900 shadow-xs ring-1 ring-orange-400/40' 
                          : 'bg-slate-50/80 hover:bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs truncate block">{p.nome}</span>
                          {isParafuso && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] bg-orange-100 text-orange-700 font-bold border border-orange-200">
                              Destaque
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-500 font-mono block mt-0.5">SKU: {p.sku}</span>
                      </div>
                      <ChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? 'text-orange-600' : 'text-slate-400'}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CARD FILTRO POR OPERADOR */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2 mb-3">
                <User className="w-4 h-4 text-emerald-600" />
                Filtrar por Responsável
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setSelectedOperador('TODOS')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                    selectedOperador === 'TODOS'
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  Todos ({operadores.reduce((acc, o) => acc + o.count, 0)})
                </button>
                {operadores.map(op => {
                  const isSel = selectedOperador === op.id || selectedOperador === op.nome;
                  return (
                    <button
                      key={op.id}
                      onClick={() => setSelectedOperador(op.nome)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 ${
                        isSel
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <User className="w-3 h-3 text-emerald-600" />
                      {op.nome}
                      <span className="text-[10px] opacity-75">({op.count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CARD FILTRO POR TIPO DE MOVIMENTO */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2 mb-3">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                Tipo de Operação
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  onClick={() => setSelectedTipo('TODOS')}
                  className={`p-2 rounded-lg border text-center font-medium transition ${
                    selectedTipo === 'TODOS'
                      ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Todas
                </button>
                <button
                  onClick={() => setSelectedTipo('SAIDA')}
                  className={`p-2 rounded-lg border text-center font-medium transition ${
                    selectedTipo === 'SAIDA'
                      ? 'bg-red-50 border-red-300 text-red-700 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Saídas (Vendas)
                </button>
                <button
                  onClick={() => setSelectedTipo('ENTRADA')}
                  className={`p-2 rounded-lg border text-center font-medium transition ${
                    selectedTipo === 'ENTRADA'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-700 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Entradas (Compras)
                </button>
                <button
                  onClick={() => setSelectedTipo('AJUSTE_SAIDA')}
                  className={`p-2 rounded-lg border text-center font-medium transition ${
                    selectedTipo === 'AJUSTE_SAIDA'
                      ? 'bg-amber-50 border-amber-300 text-amber-700 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Ajustes / Perdas
                </button>
              </div>
            </div>
          </div>

          {/* COLUNA DIREITA: TIMELINE AUDITÁVEL (QUEM RETIROU / QUEM MEXEU) */}
          <div className="lg:col-span-8 space-y-4">
            {/* SE ESTIVER EM MODO FOCO DE PRODUTO ESPECÍFICO */}
            {productFocus && (
              <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs">
                {/* CABEÇALHO DO ITEM SELECIONADO */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <span className="text-orange-600 text-[11px] font-bold tracking-wider uppercase">
                      Linha do Tempo Auditável
                    </span>
                    <h2 className="text-xl font-black text-slate-900 mt-0.5">
                      PRODUTO: {productFocus.product?.nome}
                    </h2>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                      <span className="font-mono">SKU: {productFocus.product?.sku}</span>
                      <span>•</span>
                      <span>Unidade: {productFocus.product?.unidade}</span>
                    </div>
                  </div>

                  {/* CARDS DE SALDO CONSOLIDADO DO ITEM */}
                  <div className="flex items-center gap-2">
                    <div className="bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 text-right">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">Saldo Físico Atual</span>
                      <span className="text-lg font-black text-emerald-600">
                        {productFocus.summary.saldo_atual} {productFocus.product?.unidade}
                      </span>
                    </div>
                  </div>
                </div>

                {/* RESUMO DAS MOVIMENTAÇÕES DO PRODUTO */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-4">
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-center">
                    <span className="text-[10px] text-slate-500 block">Entradas</span>
                    <span className="text-sm font-bold text-emerald-600">+{productFocus.summary.total_entradas}</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-center">
                    <span className="text-[10px] text-slate-500 block">Saídas</span>
                    <span className="text-sm font-bold text-red-600">-{productFocus.summary.total_saidas}</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-center">
                    <span className="text-[10px] text-slate-500 block">Último Operador</span>
                    <span className="text-xs font-bold text-slate-800 truncate block">
                      {productFocus.summary.ultimo_responsavel || '---'}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-center">
                    <span className="text-[10px] text-slate-500 block">Último Registro</span>
                    <span className="text-xs font-bold text-slate-800">
                      {productFocus.summary.ultima_movimentacao || '---'}
                    </span>
                  </div>
                </div>

                {/* TIMELINE VISUAL CONECTADA */}
                <div className="mt-6">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-orange-600" />
                    Histórico de Movimentações em Ordem Cronológica
                  </h3>

                  {productFocus.timeline.length === 0 ? (
                    <div className="p-4 text-center text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                      Nenhuma movimentação registrada para este item.
                    </div>
                  ) : (
                    <div className="relative border-l-2 border-slate-200 ml-4 pl-6 space-y-3.5">
                      {productFocus.timeline.map((item, idx) => {
                        const isEntrada = item.sinal === '+';
                        return (
                          <div key={item.id || idx} className="relative group">
                            {/* ÍCONE NA LINHA DO TEMPO */}
                            <div className={`absolute -left-[35px] top-1.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shadow-xs transition ${
                              isEntrada 
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-600 group-hover:bg-emerald-100' 
                                : 'bg-red-50 border-red-400 text-red-600 group-hover:bg-red-100'
                            }`}>
                              {isEntrada ? (
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowDownLeft className="w-3.5 h-3.5" />
                              )}
                            </div>

                            {/* CARD COM FORMATO EXATO DO BRIEFING DO USUÁRIO */}
                            <div className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition shadow-xs">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2 mb-2.5">
                                {/* DATA E HORA */}
                                <div className="flex items-center gap-2">
                                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                                  <span className="font-mono text-sm font-black text-slate-900">
                                    {item.data_formatada}
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    ({new Date(item.data_hora).toLocaleDateString('pt-BR')})
                                  </span>
                                </div>

                                {/* QUEM ALTEROU / RESPONSÁVEL */}
                                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700 border border-slate-200">
                                  <User className="w-3.5 h-3.5 text-orange-600" />
                                  <span>Operador:</span>
                                  <strong className="text-orange-700 font-bold">{item.responsavel_nome}</strong>
                                </div>
                              </div>

                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                {/* QUANTIDADE COM SINAL E MOTIVO */}
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className={`text-base font-extrabold ${isEntrada ? 'text-emerald-600' : 'text-red-600'}`}>
                                      {item.sinal}{item.quantidade} {item.unidade}
                                    </span>
                                    <span className="text-xs font-bold text-slate-700 px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                                      {item.operacao_label}
                                    </span>
                                  </div>

                                  {item.observacao && (
                                    <p className="text-xs text-slate-500 mt-1 italic">
                                      &ldquo;{item.observacao}&rdquo;
                                    </p>
                                  )}
                                  {item.referencia && (
                                    <span className="text-[11px] text-slate-500 font-mono block mt-0.5">
                                      Ref: {item.referencia}
                                    </span>
                                  )}
                                </div>

                                {/* SALDO ANTERIOR E RESULTANTE */}
                                <div className="text-right shrink-0 bg-slate-50 p-2 rounded-lg border border-slate-200">
                                  <span className="text-[10px] text-slate-500 block">Evolução do Saldo:</span>
                                  <div className="flex items-center gap-1.5 text-xs font-mono">
                                    <span className="text-slate-500">{item.saldo_anterior} un</span>
                                    <span className="text-slate-400">➔</span>
                                    <span className="font-bold text-slate-900">{item.saldo_posterior} un</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* AUDITORIA GLOBAL / TODAS AS MOVIMENTAÇÕES RECENTES */}
            <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-emerald-600" />
                    Feed Global de Movimentações & Rastreabilidade
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Todas as entradas, saídas e alterações realizadas pela equipe no sistema
                  </p>
                </div>

                <div className="relative min-w-[220px]">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar produto, motivo, operador..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  />
                </div>
              </div>

              {loading ? (
                <div className="py-12 text-center text-slate-500 flex items-center justify-center gap-2 text-xs">
                  <RefreshCw className="w-4 h-4 animate-spin text-orange-600" />
                  Carregando extrato de movimentações...
                </div>
              ) : timeline.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs">
                  Nenhuma movimentação encontrada para os filtros selecionados.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {timeline.map((card) => {
                    const isEntrada = card.sinal === '+';
                    return (
                      <div 
                        key={card.id}
                        onClick={() => loadProductTimeline(card.product_id)}
                        className="p-3 rounded-lg bg-slate-50/70 hover:bg-slate-100 border border-slate-200 transition cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs"
                      >
                        {/* PRODUTO E DATA */}
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                            isEntrada 
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-600' 
                              : 'bg-red-50 border-red-300 text-red-600'
                          }`}>
                            {isEntrada ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownLeft className="w-4 h-4" />}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-slate-900 truncate block">
                                {card.product_nome}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                ({card.sku})
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                              <span className="font-mono text-slate-700 font-bold">{card.data_formatada}</span>
                              <span>•</span>
                              <span>{card.operacao_label}</span>
                              {card.referencia && (
                                <>
                                  <span>•</span>
                                  <span className="font-mono text-slate-400">{card.referencia}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* QUANTIDADE, QUEM MEXEU E SALDO */}
                        <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 border-t md:border-t-0 border-slate-200 pt-2 md:pt-0">
                          {/* OPERADOR */}
                          <div className="flex items-center gap-1.5 text-xs text-slate-700">
                            <div className="w-5 h-5 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center">
                              <User className="w-3 h-3 text-orange-600" />
                            </div>
                            <span className="font-semibold text-slate-900">{card.responsavel_nome}</span>
                          </div>

                          {/* QUANTIDADE COM SINAL */}
                          <div className="text-right min-w-[70px]">
                            <span className={`text-sm font-extrabold ${isEntrada ? 'text-emerald-600' : 'text-red-600'}`}>
                              {card.sinal}{card.quantidade} {card.unidade}
                            </span>
                          </div>

                          {/* SALDO RESULTANTE */}
                          <div className="text-right min-w-[80px] hidden sm:block">
                            <span className="text-[10px] text-slate-500 block">Saldo</span>
                            <span className="text-xs font-mono font-bold text-slate-700">
                              {card.saldo_posterior} {card.unidade}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
