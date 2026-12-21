'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  ArrowDownCircle, 
  Search, 
  Barcode, 
  Warehouse, 
  Layers, 
  Package, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  ChevronLeft,
  Info
} from 'lucide-react';
import { 
  parseLocaleQuantity, 
  formatLocaleQuantity, 
  isDiscreteUnit, 
  validateQuantityForUnit 
} from '@/lib/utils/quantity';

interface ProductOption {
  id: string;
  sku: string;
  codigo_barras?: string;
  nome: string;
  unidade: string;
}

interface WarehouseOption {
  id: string;
  nome: string;
  codigo: string;
  status: string;
}

interface LocationOption {
  id: string;
  codigo: string;
  nome: string;
  status: string;
}

export default function EntradaEstoquePage() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);

  // Formulário
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [motivo, setMotivo] = useState('Recebimento de Mercadorias');
  const [observacao, setObservacao] = useState('');
  const [referencia, setReferencia] = useState('');

  // Saldo atual para pré-visualização
  const [currentBalance, setCurrentBalance] = useState<number | null>(null);

  // Estados operacionais
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string; details?: any } | null>(null);

  // Busca rápida de produto
  const [productSearch, setProductSearch] = useState('');

  // Carrega produtos e depósitos
  useEffect(() => {
    async function loadData() {
      try {
        setLoadingInitial(true);
        const [resProd, resWh] = await Promise.all([
          fetch('/api/produtos?limit=500&active=true'),
          fetch('/api/depositos'),
        ]);

        const dataProd = await resProd.json();
        const dataWh = await resWh.json();

        setProducts(dataProd.products || []);
        const activeWh = (dataWh.warehouses || []).filter((w: any) => w.status === 'ATIVO');
        setWarehouses(activeWh);

        if (activeWh.length > 0) {
          setSelectedWarehouseId(activeWh[0].id);
        }
      } catch {
        setFeedback({ type: 'error', message: 'Erro ao carregar dados iniciais.' });
      } finally {
        setLoadingInitial(false);
      }
    }
    loadData();
  }, []);

  // Carrega localizações quando o depósito muda
  useEffect(() => {
    if (!selectedWarehouseId) {
      setLocations([]);
      setSelectedLocationId('');
      return;
    }

    async function loadLocations() {
      try {
        const res = await fetch(`/api/depositos/${selectedWarehouseId}/localizacoes`);
        const data = await res.json();
        const activeLocs = (data.locations || []).filter((l: any) => l.status === 'ATIVO');
        setLocations(activeLocs);
        if (activeLocs.length > 0) {
          setSelectedLocationId(activeLocs[0].id);
        } else {
          setSelectedLocationId('');
        }
      } catch {}
    }
    loadLocations();
  }, [selectedWarehouseId]);

  // Consulta saldo atual quando produto, depósito e localização são selecionados
  useEffect(() => {
    if (selectedProductId && selectedWarehouseId && selectedLocationId) {
      async function fetchCurrentBalance() {
        try {
          const res = await fetch(
            `/api/estoque/saldos?product_id=${selectedProductId}&warehouse_id=${selectedWarehouseId}&location_id=${selectedLocationId}`
          );
          const data = await res.json();
          if (res.ok) {
            setCurrentBalance(data.balance);
          }
        } catch {
          setCurrentBalance(null);
        }
      }
      fetchCurrentBalance();
    } else {
      setCurrentBalance(null);
    }
  }, [selectedProductId, selectedWarehouseId, selectedLocationId]);

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  // Filtra produtos pela busca
  const filteredProducts = products.filter((p) => {
    if (!productSearch.trim()) return true;
    const term = productSearch.toLowerCase();
    return (
      p.nome.toLowerCase().includes(term) ||
      p.sku.toLowerCase().includes(term) ||
      (p.codigo_barras && p.codigo_barras.toLowerCase().includes(term))
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProductId) {
      setFeedback({ type: 'error', message: 'Selecione o produto.' });
      return;
    }
    if (!selectedWarehouseId) {
      setFeedback({ type: 'error', message: 'Selecione o depósito.' });
      return;
    }
    if (!selectedLocationId) {
      setFeedback({ type: 'error', message: 'Selecione a localização física.' });
      return;
    }
    const valResult = validateQuantityForUnit(quantidade, selectedProduct?.unidade);
    if (!valResult.valid) {
      setFeedback({ type: 'error', message: valResult.error || 'Informe uma quantidade válida maior que zero.' });
      return;
    }
    const finalQty = valResult.quantity;

    try {
      setSubmitting(true);
      setFeedback(null);

      const res = await fetch('/api/estoque/entrada', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: selectedProductId,
          warehouse_id: selectedWarehouseId,
          location_id: selectedLocationId,
          quantidade: finalQty,
          motivo,
          observacao,
          referencia,
          idempotency_key: `ENT-${selectedProductId}-${Date.now()}`,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Erro ao registrar entrada.' });
        return;
      }

      setFeedback({
        type: 'success',
        message: `Entrada de ${formatLocaleQuantity(finalQty, selectedProduct?.unidade)} ${selectedProduct?.unidade || 'UN'} confirmada com sucesso!`,
        details: {
          anterior: data.saldo_anterior,
          posterior: data.saldo_posterior,
        },
      });

      // Limpa campos para nova entrada
      setQuantidade('');
      setObservacao('');
      setReferencia('');
      setCurrentBalance(data.saldo_posterior);
    } catch {
      setFeedback({ type: 'error', message: 'Falha na comunicação com o servidor.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout requiredPermission="STOCK_ENTRY">
      <div className="space-y-3.5">
        {/* Header */}
        <div>
          <Link
            href="/estoque"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-blue-600 mb-2 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Voltar para Consulta de Estoque</span>
          </Link>

          <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ArrowDownCircle className="w-5 h-5 text-emerald-600" />
            Entrada Manual de Mercadoria
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Lance entradas de produtos aumentando o saldo físico na localização indicada com rastreabilidade auditada.
          </p>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-4 rounded-xl flex items-start justify-between text-sm ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-rose-50 text-rose-900 border border-rose-200'
            }`}
          >
            <div className="flex items-start gap-3">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-semibold">{feedback.message}</p>
                {feedback.details && (
                  <p className="text-xs text-emerald-700 mt-1">
                    Saldo anterior: <strong>{feedback.details.anterior}</strong> ➔ Novo saldo:{' '}
                    <strong className="text-emerald-900">{feedback.details.posterior}</strong>
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-slate-600 text-sm font-semibold ml-4"
            >
              &times;
            </button>
          </div>
        )}

        {loadingInitial ? (
          <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-2" />
            <p className="text-sm">Carregando catálogo e depósitos...</p>
          </div>
        ) : warehouses.length === 0 ? (
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-amber-800">
            <h3 className="font-bold text-base">Nenhum depósito cadastrado ou ativo</h3>
            <p className="text-sm mt-1">
              Para registrar entradas de estoque, primeiro cadastre um depósito ativo no menu{' '}
              <Link href="/depositos" className="underline font-semibold">
                Depósitos
              </Link>
              .
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3.5">
            {/* 1. Seleção de Depósito e Localização */}
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                1. Destino Físico do Armazenamento
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Depósito / Galpão <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={selectedWarehouseId}
                    onChange={(e) => setSelectedWarehouseId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:ring-2 focus:ring-blue-500"
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.nome} ({w.codigo})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Localização Física (Endereçamento) <span className="text-rose-500">*</span>
                  </label>
                  {locations.length === 0 ? (
                    <div className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
                      Nenhuma localização física cadastrada neste depósito.{' '}
                      <Link
                        href={`/depositos/${selectedWarehouseId}/localizacoes`}
                        className="underline font-semibold"
                      >
                        Cadastrar localização
                      </Link>
                    </div>
                  ) : (
                    <select
                      required
                      value={selectedLocationId}
                      onChange={(e) => setSelectedLocationId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono text-slate-900 bg-white focus:ring-2 focus:ring-blue-500"
                    >
                      {locations.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.codigo} - {l.nome}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </div>

            {/* 2. Seleção do Produto */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                2. Identificação do Produto
              </h3>

              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Filtrar produto por Nome, SKU ou Código de Barras..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Selecione o Produto <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="" disabled>Selecione um produto do catálogo...</option>
                    {filteredProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome || (p as any).name} — SKU: {p.sku} {(p.codigo_barras || (p as any).barcode) ? `(EAN: ${p.codigo_barras || (p as any).barcode})` : ''} [{p.unidade || (p as any).unit}]
                      </option>
                    ))}
                  </select>
                </div>

                {products.length === 0 && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <span>Nenhum produto cadastrado no catálogo da sua distribuidora.</span>
                    <Link
                      href="/produtos"
                      className="font-semibold text-blue-600 hover:text-blue-800 underline shrink-0"
                    >
                      Cadastrar Produto no Catálogo &rarr;
                    </Link>
                  </div>
                )}

                {selectedProduct && currentBalance !== null && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs">
                    <span className="text-slate-600">Saldo atual nesta localização:</span>
                    <strong className="text-slate-900 text-sm">
                      {currentBalance} {selectedProduct.unidade}
                    </strong>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Quantidade e Motivo */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                3. Dados da Movimentação
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Quantidade de Entrada <span className="text-rose-500">*</span>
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
                      placeholder={isDiscreteUnit(selectedProduct?.unidade) ? 'Ex: 100 (apenas número inteiro)' : 'Ex: 100 ou 9,001 (até 3 decimais)'}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-base font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500"
                    />
                    <span className="text-sm font-semibold text-slate-500 px-3 py-2 bg-slate-100 rounded-lg border border-slate-200">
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

                  {parseLocaleQuantity(quantidade) > 0 && currentBalance !== null && (
                    <p className="text-xs text-emerald-700 mt-1">
                      Novo saldo estimado:{' '}
                      <strong>
                        {formatLocaleQuantity(
                          currentBalance + parseLocaleQuantity(quantidade),
                          selectedProduct?.unidade
                        )}
                      </strong>{' '}
                      {selectedProduct?.unidade}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Motivo da Entrada <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Recebimento de Mercadorias">Recebimento de Mercadorias</option>
                    <option value="Devolução de Mercadoria">Devolução de Mercadoria</option>
                    <option value="Entrada Inicial de Estoque">Entrada Inicial de Estoque</option>
                    <option value="Produção Própria / Montagem">Produção Própria / Montagem</option>
                    <option value="Outros">Outros</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Documento de Referência (Opcional)
                  </label>
                  <input
                    type="text"
                    value={referencia}
                    onChange={(e) => setReferencia(e.target.value)}
                    placeholder="Ex: NF-1234, Romaneio 45..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Observações Operacionais
                  </label>
                  <input
                    type="text"
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                    placeholder="Ex: Conferido pelo operador no turno da manhã"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Botão de Envio */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <Link
                href="/estoque"
                className="px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg text-sm hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </Link>
              <button
                type="submit"
                disabled={submitting || locations.length === 0}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Confirmar Entrada de Estoque
              </button>
            </div>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
