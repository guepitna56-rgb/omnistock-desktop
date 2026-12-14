'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  MapPin, 
  Search, 
  Warehouse, 
  Truck, 
  ListChecks, 
  Boxes, 
  RefreshCw, 
  ArrowRight, 
  Layers, 
  CheckCircle2, 
  AlertTriangle, 
  History, 
  ArrowLeftRight, 
  Package, 
  X,
  Filter,
  Navigation,
  FileSpreadsheet
} from 'lucide-react';
import { ProductStockLocationBreakdown, StockLocationsOverviewSummary } from '@/lib/db/types';
import { ProductTimelineModal } from '@/components/estoque/ProductTimelineModal';

export default function StockLocationTrackingPage() {
  const [summary, setSummary] = useState<StockLocationsOverviewSummary | null>(null);
  const [products, setProducts] = useState<ProductStockLocationBreakdown[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filtros
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'TODOS' | 'MULTI_LOCAL' | 'EM_VEICULO' | 'EM_SEPARACAO' | 'DEPOSITO_UNICO'>('TODOS');
  const [sortFilter, setSortFilter] = useState('total_desc');

  // Modal de Extrato do Produto
  const [timelineProductId, setTimelineProductId] = useState<string | null>(null);

  // Modal de Detalhes Físicos do Produto
  const [viewingProduct, setViewingProduct] = useState<ProductStockLocationBreakdown | null>(null);

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (categoryFilter !== 'TODOS') params.set('category_filter', categoryFilter);
      if (sortFilter) params.set('sort', sortFilter);

      const res = await fetch(`/api/estoque/localizacao?${params.toString()}`);
      if (!res.ok) throw new Error('Falha ao carregar dados de localização física');
      const data = await res.json();
      setSummary(data.summary);
      setProducts(data.products || []);
    } catch {
      // Ignora erro
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const querySearch = urlParams.get('search');
      if (querySearch) {
        setSearch(querySearch);
      }
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [categoryFilter, sortFilter]);

  // Debounce na busca
  useEffect(() => {
    const handler = setTimeout(() => {
      loadData();
    }, 250);
    return () => clearTimeout(handler);
  }, [search]);

  return (
    <AppLayout requiredPermission="STOCK_VIEW" requiredModule="estoque">
      <div className="space-y-6">
        {/* Header Principal */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 uppercase tracking-wider">
              <MapPin className="w-4 h-4" />
              <span>Rastreamento Físico & Endereçamento WMS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1 flex items-center gap-2.5">
              <span>Onde Está Meu Estoque?</span>
            </h1>
            <p className="text-sm text-slate-500 mt-1 max-w-3xl">
              Localização exata em tempo real dividida por galpões físicos, veículos em rota de entrega e bancadas operacionais de separação. Nunca mais tenha unidades cadastradas no sistema sem saber onde encontrá-las.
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

            <Link
              href="/estoque/transferencias"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-md shadow-blue-600/20 transition cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>Mover / Transferir Estoque</span>
            </Link>
          </div>
        </div>

        {/* HERO KPI CARDS: Distribuição dos Ambientes */}
        {summary && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Em Depósitos Físicos */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Depósitos & Galpões
                </span>
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <Warehouse className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono">
                  {summary.total_em_depositos_fixos.toLocaleString('pt-BR')}
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">unidades prontas para venda</span>
              </div>
              <div className="mt-3 text-xs text-blue-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Alocadas em prateleiras / pulmão</span>
              </div>
            </div>

            {/* Card 2: Em Veículos / Trânsito */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Veículos & Em Rota
                </span>
                <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                  <Truck className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl sm:text-3xl font-extrabold text-purple-900 font-mono">
                  {summary.total_em_veiculos.toLocaleString('pt-BR')}
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">unidades embarcadas</span>
              </div>
              <div className="mt-3 text-xs text-purple-700 font-semibold flex items-center gap-1">
                <Navigation className="w-3.5 h-3.5" />
                <span>{summary.veiculos_com_estoque_count} veículo(s) transportando carga</span>
              </div>
            </div>

            {/* Card 3: Área de Separação / WMS */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Área de Separação
                </span>
                <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                  <ListChecks className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl sm:text-3xl font-extrabold text-amber-900 font-mono">
                  {summary.total_em_separacao_operacional.toLocaleString('pt-BR')}
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">unidades no picking/checkout</span>
              </div>
              <div className="mt-3 text-xs text-amber-800 font-semibold flex items-center gap-1">
                <Boxes className="w-3.5 h-3.5" />
                <span>Comprometidas em pedidos em fluxo</span>
              </div>
            </div>

            {/* Card 4: SKUs Multi-Local */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Itens Multi-Local
                </span>
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <Layers className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl sm:text-3xl font-extrabold text-emerald-900 font-mono">
                  {summary.percentual_multi_local}%
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">
                  {summary.skus_multi_local} de {summary.total_skus} SKUs espalhados
                </span>
              </div>
              <div className="mt-3 text-xs text-emerald-700 font-semibold flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>{summary.total_pontos_armazenagem} pontos físicos rastreados</span>
              </div>
            </div>
          </div>
        )}

        {/* BARRA DE FILTROS E BUSCA */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
            {/* Input de Busca */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por Produto, SKU, Depósito ou Placa do Veículo..."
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
              <span className="text-xs text-slate-400 font-medium">Ordenar:</span>
              <select
                value={sortFilter}
                onChange={(e) => setSortFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="total_desc">Maior Estoque Total</option>
                <option value="locais_desc">Mais Pontos Físicos (Locais)</option>
                <option value="veiculo_desc">Maior Quantidade em Veículos</option>
                <option value="nome_asc">Nome do Produto (A-Z)</option>
              </select>
            </div>
          </div>

          {/* Abas Rápidas de Categoria */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
            <button
              onClick={() => setCategoryFilter('TODOS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                categoryFilter === 'TODOS'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              Todos os Produtos
            </button>

            <button
              onClick={() => setCategoryFilter('MULTI_LOCAL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                categoryFilter === 'MULTI_LOCAL'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Em Múltiplos Locais ({summary?.skus_multi_local || 0})</span>
            </button>

            <button
              onClick={() => setCategoryFilter('EM_VEICULO')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                categoryFilter === 'EM_VEICULO'
                  ? 'bg-purple-600 text-white'
                  : 'bg-purple-50 hover:bg-purple-100 text-purple-800'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Em Veículos / Em Rota</span>
            </button>

            <button
              onClick={() => setCategoryFilter('EM_SEPARACAO')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                categoryFilter === 'EM_SEPARACAO'
                  ? 'bg-amber-600 text-white'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Em Área de Separação</span>
            </button>

            <button
              onClick={() => setCategoryFilter('DEPOSITO_UNICO')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                categoryFilter === 'DEPOSITO_UNICO'
                  ? 'bg-slate-700 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              Local Único
            </button>
          </div>
        </div>

        {/* LISTA DE PRODUTOS COM DETALHAMENTO DE LOCALIZAÇÃO */}
        {loading ? (
          <div className="p-16 text-center bg-white rounded-xl border border-slate-200">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <span className="text-xs text-slate-400 mt-2 block font-medium">
              Mapeando localização física das mercadorias...
            </span>
          </div>
        ) : products.length === 0 ? (
          <div className="p-16 text-center bg-white rounded-xl border border-slate-200 space-y-2">
            <Package className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">Nenhum produto encontrado neste filtro</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Tente redefinir os filtros ou a palavra-chave da busca.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {products.map((prod) => (
              <div 
                key={prod.product_id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-blue-300 transition-all space-y-4"
              >
                {/* Header do Card do Produto */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded uppercase tracking-wider">
                        {prod.categoria_nome}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-700">
                        SKU: {prod.sku}
                      </span>
                      {prod.codigo_barras && (
                        <span className="text-xs text-slate-400 font-mono hidden sm:inline">
                          • EAN: {prod.codigo_barras}
                        </span>
                      )}
                    </div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 mt-1">
                      {prod.nome}
                    </h2>
                  </div>

                  {/* Saldo Consolidado */}
                  <div className="flex items-baseline sm:flex-col sm:items-end gap-2 sm:gap-0 shrink-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xs text-slate-500 font-semibold">Estoque Total:</span>
                      <span className="text-2xl font-black text-slate-900 font-mono">
                        {prod.estoque_total.toLocaleString('pt-BR')}
                      </span>
                      <span className="text-xs font-bold text-slate-500 uppercase">{prod.unidade}</span>
                    </div>
                    <span className="text-xs font-medium text-emerald-600">
                      Disponível p/ Venda: <strong>{prod.disponivel_venda} {prod.unidade}</strong>
                    </span>
                  </div>
                </div>

                {/* GRID DE DISTRIBUIÇÃO FÍSICA: Onde as unidades estão exatamente! */}
                <div className="pt-3 border-t border-slate-100">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center justify-between">
                    <span>Distribuição Física ({prod.locais.length} local{prod.locais.length > 1 ? 'is' : ''})</span>
                    <button
                      onClick={() => setViewingProduct(prod)}
                      className="text-blue-600 hover:text-blue-800 text-[11px] font-bold lowercase tracking-normal hover:underline"
                    >
                      detalhar endereçamento completo →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {prod.locais.map((loc) => {
                      const isVeiculo = loc.categoria === 'VEICULO';
                      const isSeparacao = loc.categoria === 'AREA_SEPARACAO';
                      const isOutro = loc.categoria !== 'DEPOSITO_FISICO' && !isVeiculo && !isSeparacao;

                      return (
                        <div
                          key={loc.id}
                          className={`p-3 rounded-xl border flex items-center justify-between transition ${
                            isVeiculo 
                              ? 'bg-purple-50/50 border-purple-200 text-purple-950'
                              : isSeparacao
                              ? 'bg-amber-50/50 border-amber-200 text-amber-950'
                              : isOutro
                              ? 'bg-rose-50/50 border-rose-200 text-rose-950'
                              : 'bg-slate-50/80 border-slate-200 text-slate-900'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="flex items-center gap-1.5 font-bold text-xs truncate">
                              {isVeiculo ? (
                                <Truck className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                              ) : isSeparacao ? (
                                <ListChecks className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              ) : (
                                <Warehouse className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              )}
                              <span className="truncate">{loc.nome_local}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 truncate mt-0.5">
                              {loc.tipo_detalhe}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-base font-black font-mono">
                              {loc.quantidade.toLocaleString('pt-BR')}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400 block -mt-1">{loc.unidade}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Footer de Ações Rápidas */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-3 text-slate-400 text-[11px]">
                    {prod.total_em_veiculos > 0 && (
                      <span className="text-purple-700 font-semibold flex items-center gap-1">
                        <Truck className="w-3 h-3" />
                        {prod.total_em_veiculos} {prod.unidade} em trânsito
                      </span>
                    )}
                    {prod.total_em_separacao > 0 && (
                      <span className="text-amber-800 font-semibold flex items-center gap-1">
                        <ListChecks className="w-3 h-3" />
                        {prod.total_em_separacao} {prod.unidade} no picking
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setTimelineProductId(prod.product_id)}
                      className="px-2.5 py-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition font-medium inline-flex items-center gap-1"
                    >
                      <History className="w-3.5 h-3.5 text-slate-400" />
                      <span>Ver Extrato</span>
                    </button>

                    <Link
                      href={`/estoque/transferencias?product_id=${prod.product_id}`}
                      className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg font-bold transition inline-flex items-center gap-1"
                    >
                      <ArrowLeftRight className="w-3 h-3" />
                      <span>Transferir</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* MODAL DE RAIO-X COMPLETO DO PRODUTO */}
        {viewingProduct && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-base">{viewingProduct.nome}</h3>
                    <span className="text-xs text-slate-500 font-mono">
                      SKU: {viewingProduct.sku} • Categoria: {viewingProduct.categoria_nome}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setViewingProduct(null)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                {/* Resumo Consolidado */}
                <div className="grid grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 text-center">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Estoque Total</span>
                    <div className="text-xl font-black text-slate-900 font-mono mt-0.5">
                      {viewingProduct.estoque_total} {viewingProduct.unidade}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-emerald-600 uppercase">Disponível Venda</span>
                    <div className="text-xl font-black text-emerald-600 font-mono mt-0.5">
                      {viewingProduct.disponivel_venda} {viewingProduct.unidade}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Pontos Físicos</span>
                    <div className="text-xl font-black text-blue-600 font-mono mt-0.5">
                      {viewingProduct.locais.length}
                    </div>
                  </div>
                </div>

                {/* Lista Completa dos Pontos */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Onde cada unidade está localizada:
                  </h4>

                  {viewingProduct.locais.map((loc, idx) => (
                    <div
                      key={loc.id || idx}
                      className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between hover:bg-slate-50 transition"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`p-2.5 rounded-xl ${
                          loc.categoria === 'VEICULO' ? 'bg-purple-100 text-purple-700' :
                          loc.categoria === 'AREA_SEPARACAO' ? 'bg-amber-100 text-amber-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          {loc.categoria === 'VEICULO' ? <Truck className="w-5 h-5" /> :
                           loc.categoria === 'AREA_SEPARACAO' ? <ListChecks className="w-5 h-5" /> :
                           <Warehouse className="w-5 h-5" />}
                        </div>

                        <div>
                          <div className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                            <span>{loc.nome_local}</span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                              {loc.codigo}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {loc.tipo_detalhe}
                          </p>
                          {loc.manifest_number && (
                            <span className="text-[11px] text-purple-700 font-semibold mt-1 inline-block">
                              Carga vinculada: Romaneio {loc.manifest_number}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-xl font-black text-slate-900 font-mono">
                          {loc.quantidade} <span className="text-xs text-slate-500">{loc.unidade}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          loc.disponivel_para_venda
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          {loc.disponivel_para_venda ? 'Livre p/ Venda' : 'Retido / Em Trânsito'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <Link
                  href={`/estoque/transferencias?product_id=${viewingProduct.product_id}`}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>Transferir Unidades</span>
                </Link>

                <button
                  onClick={() => setViewingProduct(null)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Extrato do Produto */}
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
