'use client';

import React, { useEffect, useState, useMemo, Suspense } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  ArrowLeftRight, 
  Plus, 
  Warehouse, 
  Layers, 
  Package, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  X, 
  Clock, 
  Check, 
  Ban,
  ArrowRight,
  History,
  Search,
  Filter,
  Truck,
  MapPin,
  RefreshCw,
  Boxes
} from 'lucide-react';
import { TransferStatus } from '@/lib/db/types';
import { 
  parseLocaleQuantity, 
  formatLocaleQuantity, 
  isDiscreteUnit, 
  validateQuantityForUnit 
} from '@/lib/utils/quantity';

interface TransferItem {
  id: string;
  origin_warehouse_id: string;
  destination_warehouse_id: string;
  origin_location_id: string;
  destination_location_id: string;
  product_id: string;
  quantidade: number;
  status: TransferStatus;
  motivo: string;
  observacao?: string;
  user_nome: string;
  produto_nome: string;
  produto_sku: string;
  origem_deposito_nome: string;
  destino_deposito_nome: string;
  origem_localizacao_codigo: string;
  destino_localizacao_codigo: string;
  created_at: string;
}

function TransferenciasContent() {
  const { hasPermission } = useAuth();
  const searchParams = useSearchParams();
  const initialProductId = searchParams.get('product_id') || '';
  const initialTab = searchParams.get('tab') === 'historico' ? 'historico' : 'nova';

  // Controle de Abas
  const [activeTab, setActiveTab] = useState<'nova' | 'historico'>(initialTab);

  // Lista de transferências e carregamento
  const [transfers, setTransfers] = useState<TransferItem[]>([]);
  const [loadingTransfers, setLoadingTransfers] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | TransferStatus>('ALL');
  const [searchHistory, setSearchHistory] = useState('');

  // Dados auxiliares para o formulário
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [originLocations, setOriginLocations] = useState<any[]>([]);
  const [destLocations, setDestLocations] = useState<any[]>([]);
  const [productSearch, setProductSearch] = useState('');

  // Saldo na origem
  const [originBalance, setOriginBalance] = useState<number | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(false);

  // Campos do formulário
  const [tipoTransferencia, setTipoTransferencia] = useState<'INTERNA' | 'ENTRE_DEPOSITOS'>('INTERNA');
  const [selectedProductId, setSelectedProductId] = useState(initialProductId);
  const [originWarehouseId, setOriginWarehouseId] = useState('');
  const [destWarehouseId, setDestWarehouseId] = useState('');
  const [originLocationId, setOriginLocationId] = useState('');
  const [destLocationId, setDestLocationId] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [motivo, setMotivo] = useState('Reabastecimento Operacional');
  const [observacao, setObservacao] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const canTransfer = hasPermission('STOCK_TRANSFER');

  // Buscar transferências
  const fetchTransfers = async () => {
    try {
      setLoadingTransfers(true);
      const res = await fetch('/api/estoque/transferencias');
      const data = await res.json();
      if (res.ok) {
        setTransfers(data.transfers || []);
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao carregar histórico de transferências.' });
    } finally {
      setLoadingTransfers(false);
    }
  };

  // Carregar produtos e depósitos
  const loadInitialData = async () => {
    try {
      const [resProd, resWh] = await Promise.all([
        fetch('/api/produtos?limit=500&active=true'),
        fetch('/api/depositos'),
      ]);
      const dataProd = await resProd.json();
      const dataWh = await resWh.json();

      const prodList = dataProd.products || [];
      const activeWh = (dataWh.warehouses || []).filter((w: any) => w.status === 'ATIVO');

      setProducts(prodList);
      setWarehouses(activeWh);

      if (initialProductId) {
        setSelectedProductId(initialProductId);
        setActiveTab('nova');
      }

      if (activeWh.length > 0) {
        setOriginWarehouseId(activeWh[0].id);
        setDestWarehouseId(activeWh.length > 1 ? activeWh[1].id : activeWh[0].id);
      }
    } catch {}
  };

  useEffect(() => {
    fetchTransfers();
    loadInitialData();
  }, []);

  // Carregar localizações de origem
  useEffect(() => {
    if (!originWarehouseId) return;
    async function loadOrigLoc() {
      try {
        const res = await fetch(`/api/depositos/${originWarehouseId}/localizacoes`);
        const data = await res.json();
        const active = (data.locations || []).filter((l: any) => l.status === 'ATIVO');
        setOriginLocations(active);
        if (active.length > 0) {
          setOriginLocationId(active[0].id);
        } else {
          setOriginLocationId('');
        }
      } catch {}
    }
    loadOrigLoc();
  }, [originWarehouseId]);

  // Carregar localizações de destino
  useEffect(() => {
    const whId = tipoTransferencia === 'INTERNA' ? originWarehouseId : destWarehouseId;
    if (!whId) return;
    async function loadDestLoc() {
      try {
        const res = await fetch(`/api/depositos/${whId}/localizacoes`);
        const data = await res.json();
        const active = (data.locations || []).filter((l: any) => l.status === 'ATIVO');
        setDestLocations(active);
        if (active.length > 0) {
          if (tipoTransferencia === 'INTERNA') {
            const different = active.find((l: any) => l.id !== originLocationId);
            setDestLocationId(different ? different.id : (active[1]?.id || active[0].id));
          } else {
            setDestLocationId(active[0].id);
          }
        } else {
          setDestLocationId('');
        }
      } catch {}
    }
    loadDestLoc();
  }, [originWarehouseId, destWarehouseId, tipoTransferencia, originLocationId]);

  // Consultar saldo disponível na origem
  useEffect(() => {
    if (!selectedProductId || !originWarehouseId || !originLocationId) {
      setOriginBalance(null);
      return;
    }

    async function checkBalance() {
      try {
        setLoadingBalance(true);
        const res = await fetch(
          `/api/estoque/saldos?product_id=${selectedProductId}&warehouse_id=${originWarehouseId}&location_id=${originLocationId}`
        );
        const data = await res.json();
        if (res.ok) {
          setOriginBalance(data.available ?? data.balance ?? 0);
        } else {
          setOriginBalance(null);
        }
      } catch {
        setOriginBalance(null);
      } finally {
        setLoadingBalance(false);
      }
    }

    checkBalance();
  }, [selectedProductId, originWarehouseId, originLocationId]);

  // Submissão do formulário de transferência
  const handleSaveTransfer = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProductId) {
      setFormError('Selecione o produto a ser transferido.');
      return;
    }

    const valResult = validateQuantityForUnit(quantidade, selectedProduct?.unidade);
    if (!valResult.valid) {
      setFormError(valResult.error || 'Informe uma quantidade válida maior que zero.');
      return;
    }
    const finalQty = valResult.quantity;

    if (originBalance !== null && finalQty > originBalance) {
      setFormError(`Quantidade insuficiente no local de origem. Saldo disponível: ${originBalance}, solicitado: ${finalQty}.`);
      return;
    }

    if (tipoTransferencia === 'INTERNA') {
      if (!destLocationId || originLocationId === destLocationId) {
        setFormError('Na transferência interna, a localização de destino deve ser diferente da localização de origem.');
        return;
      }
    } else {
      if (!destWarehouseId || originWarehouseId === destWarehouseId) {
        setFormError('Na transferência entre depósitos, selecione depósitos de origem e destino distintos.');
        return;
      }
      if (!destLocationId) {
        setFormError('Selecione a localização física no depósito de destino.');
        return;
      }
    }

    try {
      setSubmitting(true);
      setFormError(null);

      const payload = {
        tipo_transferencia: tipoTransferencia === 'INTERNA' ? 'INTERNA' : 'ENTRE_DEPOSITOS',
        product_id: selectedProductId,
        warehouse_id: originWarehouseId,
        origin_warehouse_id: originWarehouseId,
        destination_warehouse_id: destWarehouseId,
        origin_location_id: originLocationId,
        destination_location_id: destLocationId,
        quantidade: finalQty,
        motivo,
        observacao,
      };

      const res = await fetch('/api/estoque/transferencias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Erro ao efetuar transferência.');
        return;
      }

      setFeedback({
        type: 'success',
        message: tipoTransferencia === 'INTERNA'
          ? `Transferência interna de ${formatLocaleQuantity(finalQty, selectedProduct?.unidade)} ${selectedProduct?.unidade || 'UN'} executada com sucesso!`
          : `Transferência entre depósitos de ${formatLocaleQuantity(finalQty, selectedProduct?.unidade)} ${selectedProduct?.unidade || 'UN'} gerada! Mercadoria está em trânsito.`,
      });

      // Limpar formulário
      setQuantidade('');
      setObservacao('');
      fetchTransfers();
      // Atualizar saldo
      setOriginBalance((prev) => (prev !== null ? Math.max(0, prev - finalQty) : null));
    } catch {
      setFormError('Erro de conexão ao salvar a transferência.');
    } finally {
      setSubmitting(false);
    }
  };

  // Ações de Receber e Cancelar no Histórico
  const handleReceive = async (transferId: string) => {
    if (!confirm('Confirmar o recebimento físico desta mercadoria no depósito de destino?')) return;

    try {
      const res = await fetch(`/api/estoque/transferencias/${transferId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RECEIVE' }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: 'Transferência recebida e creditada no destino com sucesso!' });
        fetchTransfers();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao receber transferência.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro na conexão com o servidor.' });
    }
  };

  const handleCancel = async (transferId: string) => {
    if (!confirm('Deseja realmente cancelar esta transferência? A mercadoria será estornada para a origem.')) return;

    try {
      const res = await fetch(`/api/estoque/transferencias/${transferId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CANCEL' }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: 'Transferência cancelada e saldo estornado para a origem.' });
        fetchTransfers();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao cancelar transferência.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro na conexão com o servidor.' });
    }
  };

  // Produtos filtrados
  const filteredProducts = useMemo(() => {
    if (!productSearch.trim()) return products;
    const term = productSearch.toLowerCase();
    return products.filter(
      (p) =>
        p.nome.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term) ||
        (p.codigo_barras && p.codigo_barras.toLowerCase().includes(term))
    );
  }, [products, productSearch]);

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const qtyNum = parseLocaleQuantity(quantidade);
  const isInsufficient = originBalance !== null && originBalance > 0 && qtyNum > originBalance;

  // Filtragem de Histórico
  const filteredHistory = useMemo(() => {
    return transfers.filter((t) => {
      const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
      const term = searchHistory.toLowerCase().trim();
      const matchesSearch =
        !term ||
        t.produto_nome.toLowerCase().includes(term) ||
        t.produto_sku.toLowerCase().includes(term) ||
        t.origem_deposito_nome.toLowerCase().includes(term) ||
        t.destino_deposito_nome.toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [transfers, statusFilter, searchHistory]);

  const inTransitCount = transfers.filter((t) => t.status === 'EM_TRANSFERENCIA').length;
  const finishedCount = transfers.filter((t) => t.status === 'FINALIZADA').length;
  const canceledCount = transfers.filter((t) => t.status === 'CANCELADA').length;

  return (
    <AppLayout requiredPermission="STOCK_TRANSFER">
      <div className="space-y-3.5">
        {/* Header Superior */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Link href="/estoque" className="hover:text-blue-600 transition">
                Estoque
              </Link>
              <span>/</span>
              <span className="text-slate-800 font-semibold">Transferências</span>
            </div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <ArrowLeftRight className="w-5 h-5 text-blue-600" />
              Transferências de Estoque
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Movimente itens entre locais físicos do mesmo galpão ou transfira mercadorias entre depósitos com controle de trânsito.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/estoque"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium rounded-lg text-xs transition shadow-2xs"
            >
              <Boxes className="w-4 h-4 text-slate-500" />
              Ver Estoque Geral
            </Link>
          </div>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-4 rounded-xl flex items-center justify-between text-sm transition-all ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs'
                : 'bg-rose-50 text-rose-800 border border-rose-200 shadow-xs'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span className="font-medium">{feedback.message}</span>
            </div>
            <div className="flex items-center gap-2">
              {feedback.type === 'success' && activeTab === 'nova' && (
                <button
                  onClick={() => setActiveTab('historico')}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-900 underline"
                >
                  Ver no Histórico
                </button>
              )}
              <button
                onClick={() => setFeedback(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none font-bold ml-2"
              >
                &times;
              </button>
            </div>
          </div>
        )}

        {/* NAVEGAÇÃO ENTRE ABAS */}
        <div className="border-b border-slate-200">
          <nav className="flex space-x-2 sm:space-x-8">
            <button
              onClick={() => {
                setActiveTab('nova');
                setFormError(null);
              }}
              className={`py-3 px-3 font-semibold text-sm border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                activeTab === 'nova'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>Nova Transferência</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                Operação
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab('historico');
                setFormError(null);
              }}
              className={`py-3 px-3 font-semibold text-sm border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                activeTab === 'historico'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Histórico de Transferências</span>
              {inTransitCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 animate-pulse">
                  {inTransitCount} em trânsito
                </span>
              )}
              {inTransitCount === 0 && transfers.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                  {transfers.length}
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* ============================================================ */}
        {/* ABA 1: FORMULÁRIO COMPLETO DE TRANSFERÊNCIA */}
        {/* ============================================================ */}
        {activeTab === 'nova' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            <div className="lg:col-span-8">
              <form onSubmit={handleSaveTransfer} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-4 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                  <div>
                    <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
                      <ArrowLeftRight className="w-5 h-5 text-blue-600" />
                      Registrar Transferência de Mercadorias
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Transfira saldos entre ruas/prateleiras do mesmo depósito ou envie produtos para outra filial.
                    </p>
                  </div>
                </div>

                <div className="p-4 space-y-3.5">
                  {formError && (
                    <div className="p-4 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-sm flex items-start gap-2.5">
                      <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
                      <div>
                        <strong className="block font-bold">Atenção ao preencher:</strong>
                        <span>{formError}</span>
                      </div>
                    </div>
                  )}

                  {/* 1. Modalidade da Transferência */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      1. Modalidade da Transferência
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setTipoTransferencia('INTERNA')}
                        className={`p-4 rounded-xl border text-left transition flex items-start gap-3 cursor-pointer ${
                          tipoTransferencia === 'INTERNA'
                            ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20'
                            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className={`p-2 rounded-lg ${tipoTransferencia === 'INTERNA' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                          <Warehouse className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 text-sm block">
                            Transferência Interna
                          </span>
                          <span className="text-xs text-slate-500 mt-0.5 block">
                            Mesmo galpão: Mover entre posições (ex: pulmão ➔ picking).
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTipoTransferencia('ENTRE_DEPOSITOS')}
                        className={`p-4 rounded-xl border text-left transition flex items-start gap-3 cursor-pointer ${
                          tipoTransferencia === 'ENTRE_DEPOSITOS'
                            ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20'
                            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className={`p-2 rounded-lg ${tipoTransferencia === 'ENTRE_DEPOSITOS' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                          <Truck className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 text-sm block">
                            Entre Depósitos / Filiais
                          </span>
                          <span className="text-xs text-slate-500 mt-0.5 block">
                            Envolve transporte físico entre dois galpões com confirmação de recebimento.
                          </span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* 2. Seleção de Produto */}
                  <div className="pt-4 border-t border-slate-100">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      2. Seleção do Produto <span className="text-rose-500">*</span>
                    </label>

                    <div className="space-y-3">
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Filtrar por nome, SKU ou código de barras..."
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <select
                        required
                        value={selectedProductId}
                        onChange={(e) => setSelectedProductId(e.target.value)}
                        className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 bg-white focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="" disabled>
                          Selecione o produto a ser transferido...
                        </option>
                        {filteredProducts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nome} — SKU: {p.sku} [{p.unidade}]
                          </option>
                        ))}
                      </select>

                      {selectedProduct && (
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <Package className="w-5 h-5 text-blue-600 shrink-0" />
                            <div>
                              <div className="font-bold text-slate-900 text-xs">
                                {selectedProduct.nome}
                              </div>
                              <div className="text-[11px] font-mono text-slate-500">
                                SKU: {selectedProduct.sku} {selectedProduct.codigo_barras && `• EAN: ${selectedProduct.codigo_barras}`}
                              </div>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-700 text-xs">
                            Unidade: {selectedProduct.unidade}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3. Origem e Destino */}
                  <div className="pt-4 border-t border-slate-100">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      3. Origem e Destino Físico
                    </label>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* ORIGEM */}
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                          <MapPin className="w-4 h-4 text-rose-500" />
                          <span>PONTO DE ORIGEM (RETIRADA)</span>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Depósito Origem <span className="text-rose-500">*</span>
                          </label>
                          <select
                            value={originWarehouseId}
                            onChange={(e) => setOriginWarehouseId(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 bg-white"
                          >
                            {warehouses.map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.nome} ({w.codigo})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Localização Origem <span className="text-rose-500">*</span>
                          </label>
                          <select
                            value={originLocationId}
                            onChange={(e) => setOriginLocationId(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 bg-white"
                          >
                            {originLocations.map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.codigo} {l.nome !== l.codigo ? `(${l.nome})` : ''}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Card de Saldo Atual na Origem */}
                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-medium">Saldo Disponível no Local:</span>
                          <span className="font-extrabold text-slate-900 font-mono">
                            {loadingBalance ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 inline" />
                            ) : originBalance !== null ? (
                              `${formatLocaleQuantity(originBalance)} ${selectedProduct?.unidade || 'UN'}`
                            ) : (
                              '—'
                            )}
                          </span>
                        </div>
                      </div>

                      {/* DESTINO */}
                      <div className="p-4 bg-blue-50/40 rounded-xl border border-blue-200 space-y-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-blue-800">
                          <MapPin className="w-4 h-4 text-blue-600" />
                          <span>PONTO DE DESTINO (ENTREGA)</span>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Depósito Destino <span className="text-rose-500">*</span>
                          </label>
                          {tipoTransferencia === 'INTERNA' ? (
                            <div className="px-3 py-2 bg-white text-xs font-medium text-slate-600 rounded-lg border border-slate-200">
                              {warehouses.find((w) => w.id === originWarehouseId)?.nome || 'Mesmo Depósito de Origem'}
                            </div>
                          ) : (
                            <select
                              value={destWarehouseId}
                              onChange={(e) => setDestWarehouseId(e.target.value)}
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 bg-white"
                            >
                              {warehouses.map((w) => (
                                <option key={w.id} value={w.id}>
                                  {w.nome} ({w.codigo})
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Localização Destino <span className="text-rose-500">*</span>
                          </label>
                          <select
                            value={destLocationId}
                            onChange={(e) => setDestLocationId(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 bg-white"
                          >
                            {destLocations.map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.codigo} {l.nome !== l.codigo ? `(${l.nome})` : ''}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="pt-2 border-t border-blue-200/60 text-xs text-blue-700 font-medium">
                          {tipoTransferencia === 'INTERNA'
                            ? '✓ Crédito imediato no mesmo depósito.'
                            : '🚚 Ficará em trânsito até conferência e recebimento no destino.'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. Quantidade e Motivo */}
                  <div className="pt-4 border-t border-slate-100">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      4. Quantidade e Justificativa
                    </label>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Quantidade a Transferir <span className="text-rose-500">*</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            inputMode={isDiscreteUnit(selectedProduct?.unidade) ? 'numeric' : 'decimal'}
                            required
                            value={quantidade}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (isDiscreteUnit(selectedProduct?.unidade)) {
                                if (/^[0-9]*$/.test(val)) {
                                  setQuantidade(val);
                                }
                              } else {
                                if (/^[0-9.,]*$/.test(val)) {
                                  setQuantidade(val);
                                }
                              }
                            }}
                            placeholder={isDiscreteUnit(selectedProduct?.unidade) ? 'Ex: 10 (apenas número inteiro)' : 'Ex: 10 ou 9,001 (até 3 decimais)'}
                            className={`w-full px-3 py-2 border rounded-xl text-base font-bold text-slate-900 focus:ring-2 ${
                              isInsufficient
                                ? 'border-rose-400 focus:ring-rose-500 text-rose-900'
                                : 'border-slate-300 focus:ring-blue-500'
                            }`}
                          />
                          <span className="text-sm font-bold text-slate-600 px-3 py-2 bg-slate-100 rounded-xl border border-slate-200">
                            {selectedProduct?.unidade || 'UN'}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-500 mt-1">
                          {isDiscreteUnit(selectedProduct?.unidade) ? (
                            <span className="text-slate-600 font-medium">ℹ️ Unidade discreta ({selectedProduct?.unidade || 'UN'}) aceita apenas números inteiros.</span>
                          ) : (
                            <span className="text-slate-600 font-medium">ℹ️ Unidade de medida ({selectedProduct?.unidade || 'KG'}) permite até 3 casas decimais.</span>
                          )}
                        </p>

                        {isInsufficient && (
                          <p className="text-xs font-bold text-rose-600 mt-1">
                            ⚠️ Quantidade superior ao saldo disponível no local de origem ({originBalance}).
                          </p>
                        )}

                        {!isInsufficient && qtyNum > 0 && originBalance !== null && (
                          <p className="text-xs text-slate-500 mt-1">
                            Saldo restante na origem:{' '}
                            <strong>{formatLocaleQuantity(originBalance - qtyNum, selectedProduct?.unidade)}</strong>{' '}
                            {selectedProduct?.unidade}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Motivo da Transferência <span className="text-rose-500">*</span>
                        </label>
                        <select
                          value={motivo}
                          onChange={(e) => setMotivo(e.target.value)}
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-900 bg-white focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="Reabastecimento Operacional">Reabastecimento Operacional</option>
                          <option value="Remanejamento de Picking">Remanejamento de Picking</option>
                          <option value="Transferência entre Filiais">Transferência entre Filiais</option>
                          <option value="Organização e Endereçamento">Organização e Endereçamento</option>
                          <option value="Segregação de Lote">Segregação de Lote</option>
                          <option value="Outros">Outros</option>
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Observações Operacionais (Opcional)
                        </label>
                        <input
                          type="text"
                          value={observacao}
                          onChange={(e) => setObservacao(e.target.value)}
                          placeholder="Ex: Pedido de transferência interno #124, palete 14..."
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="submit"
                    disabled={submitting || !canTransfer}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Confirmar e Executar Transferência
                  </button>
                </div>
              </form>
            </div>

            {/* Sidebar informativo com resumo */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Boxes className="w-4 h-4 text-blue-600" />
                  Resumo da Movimentação
                </h3>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Modalidade:</span>
                    <span className="font-bold text-slate-800">
                      {tipoTransferencia === 'INTERNA' ? 'Interna (Mesmo Armazém)' : 'Entre Depósitos'}
                    </span>
                  </div>

                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Produto:</span>
                    <span className="font-bold text-slate-800 truncate max-w-[160px]">
                      {selectedProduct?.nome || 'Nenhum'}
                    </span>
                  </div>

                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Quantidade:</span>
                    <span className="font-extrabold text-blue-600 font-mono text-sm">
                      {qtyNum > 0 ? `${formatLocaleQuantity(qtyNum)} ${selectedProduct?.unidade || 'UN'}` : '0'}
                    </span>
                  </div>

                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Origem:</span>
                    <span className="font-mono text-slate-800 text-right">
                      {warehouses.find((w) => w.id === originWarehouseId)?.codigo || '---'} : {originLocations.find((l) => l.id === originLocationId)?.codigo || '---'}
                    </span>
                  </div>

                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Destino:</span>
                    <span className="font-mono text-slate-800 text-right">
                      {tipoTransferencia === 'INTERNA'
                        ? warehouses.find((w) => w.id === originWarehouseId)?.codigo
                        : warehouses.find((w) => w.id === destWarehouseId)?.codigo || '---'}{' '}
                      : {destLocations.find((l) => l.id === destLocationId)?.codigo || '---'}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-blue-50 rounded-xl text-[11px] text-blue-800 space-y-1">
                  <strong>Regra de Acuracidade WMS:</strong>
                  <p>
                    O saldo de origem é deduzido imediatamente no livro-razão imutável, garantindo que nenhum item seja reservado em duplicidade.
                  </p>
                </div>
              </div>

              {/* Card de Atalho para o Histórico */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 text-xs">Acompanhar Cargas</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {inTransitCount > 0 ? `${inTransitCount} transferências em trânsito` : 'Consulte transferências passadas'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('historico')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition"
                >
                  Abrir Histórico
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* ABA 2: HISTÓRICO DE TRANSFERÊNCIAS E CARGAS EM TRÂNSITO */}
        {/* ============================================================ */}
        {activeTab === 'historico' && (
          <div className="space-y-4">
            {/* KPI Cards de Resumo */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Registrado</span>
                <p className="text-lg font-black text-slate-900 mt-1">{transfers.length}</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-2xs">
                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Em Trânsito</span>
                <p className="text-lg font-black text-amber-900 mt-1">{inTransitCount}</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-2xs">
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Recebidas</span>
                <p className="text-lg font-black text-emerald-900 mt-1">{finishedCount}</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Canceladas</span>
                <p className="text-lg font-black text-slate-700 mt-1">{canceledCount}</p>
              </div>
            </div>

            {/* Barra de Filtros */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar por produto, SKU ou depósito..."
                  value={searchHistory}
                  onChange={(e) => setSearchHistory(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 font-medium"
                >
                  <option value="ALL">Status: Todos</option>
                  <option value="EM_TRANSFERENCIA">Em Trânsito</option>
                  <option value="FINALIZADA">Recebida</option>
                  <option value="CANCELADA">Cancelada</option>
                </select>

                <button
                  type="button"
                  onClick={fetchTransfers}
                  title="Atualizar lista"
                  className="p-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingTransfers ? 'animate-spin text-blue-600' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('nova')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nova Transferência
                </button>
              </div>
            </div>

            {/* Tabela do Histórico */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              {loadingTransfers ? (
                <div className="flex flex-col items-center justify-center p-12 text-slate-400">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
                  <p className="text-sm">Carregando histórico de transferências...</p>
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="p-12 text-center max-w-md mx-auto">
                  <ArrowLeftRight className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-base font-semibold text-slate-900">
                    Nenhuma transferência encontrada
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 mb-6">
                    {searchHistory || statusFilter !== 'ALL'
                      ? 'Nenhum registro corresponde aos filtros selecionados.'
                      : 'Realize transferências para redistribuir mercadorias entre seus galpões ou endereços físicos.'}
                  </p>
                  <button
                    onClick={() => setActiveTab('nova')}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Iniciar Transferência
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-600 border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                      <tr>
                        <th className="px-4 py-3">Produto</th>
                        <th className="px-4 py-3 text-center">Qtd.</th>
                        <th className="px-4 py-3">Origem</th>
                        <th className="px-4 py-3">Destino</th>
                        <th className="px-4 py-3 text-center">Status</th>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-4 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredHistory.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/75 transition-colors">
                          <td className="px-4 py-4">
                            <div className="font-semibold text-slate-900">{t.produto_nome}</div>
                            <div className="text-xs font-mono text-slate-400">SKU: {t.produto_sku}</div>
                          </td>
                          <td className="px-4 py-4 text-center font-bold text-slate-900 font-mono">
                            {formatLocaleQuantity(t.quantidade)}
                          </td>
                          <td className="px-4 py-4 text-xs">
                            <div className="font-medium text-slate-800">{t.origem_deposito_nome}</div>
                            <div className="font-mono text-slate-500 mt-0.5">Local: {t.origem_localizacao_codigo}</div>
                          </td>
                          <td className="px-4 py-4 text-xs">
                            <div className="font-medium text-slate-800">{t.destino_deposito_nome}</div>
                            <div className="font-mono text-slate-500 mt-0.5">Local: {t.destino_localizacao_codigo}</div>
                          </td>
                          <td className="px-4 py-4 text-center">
                            {t.status === 'EM_TRANSFERENCIA' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                <Clock className="w-3 h-3 text-amber-600" />
                                Em Trânsito
                              </span>
                            ) : t.status === 'FINALIZADA' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <Check className="w-3 h-3 text-emerald-600" />
                                Recebida
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                <Ban className="w-3 h-3 text-slate-400" />
                                Cancelada
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-4 text-xs text-slate-500">
                            {new Date(t.created_at).toLocaleDateString('pt-BR')}
                          </td>
                          <td className="px-4 py-4 text-right">
                            {t.status === 'EM_TRANSFERENCIA' && canTransfer && (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleReceive(t.id)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold transition-colors cursor-pointer"
                                >
                                  Receber
                                </button>
                                <button
                                  onClick={() => handleCancel(t.id)}
                                  className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs font-medium transition-colors cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default function TransferenciasPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <TransferenciasContent />
    </Suspense>
  );
}
