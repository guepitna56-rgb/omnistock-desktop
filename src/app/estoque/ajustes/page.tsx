'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  SlidersHorizontal, 
  Search, 
  Warehouse, 
  Package, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  ChevronLeft,
  AlertTriangle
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

export default function AjustesEstoquePage() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);

  // Formulário
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [tipoAjuste, setTipoAjuste] = useState<'AJUSTE_ENTRADA' | 'AJUSTE_SAIDA'>('AJUSTE_ENTRADA');
  const [quantidade, setQuantidade] = useState('');
  const [motivo, setMotivo] = useState('Ajuste por Divergência');
  const [observacao, setObservacao] = useState('');

  const [currentBalance, setCurrentBalance] = useState<number | null>(null);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string; details?: any } | null>(null);

  const [productSearch, setProductSearch] = useState('');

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
        setFeedback({ type: 'error', message: 'Erro ao carregar dados.' });
      } finally {
        setLoadingInitial(false);
      }
    }
    loadData();
  }, []);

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

  const filteredProducts = products.filter((p) => {
    if (!productSearch.trim()) return true;
    const term = productSearch.toLowerCase();
    return (
      p.nome.toLowerCase().includes(term) ||
      p.sku.toLowerCase().includes(term) ||
      (p.codigo_barras && p.codigo_barras.toLowerCase().includes(term))
    );
  });

  const isDiscrete = isDiscreteUnit(selectedProduct?.unidade);
  const qtyNum = parseLocaleQuantity(quantidade);
  const isNegativeExceeded = tipoAjuste === 'AJUSTE_SAIDA' && currentBalance !== null && qtyNum > currentBalance;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProductId || !selectedWarehouseId || !selectedLocationId) {
      setFeedback({ type: 'error', message: 'Preencha todos os campos obrigatórios.' });
      return;
    }

    const valResult = validateQuantityForUnit(quantidade, selectedProduct?.unidade);
    if (!valResult.valid) {
      setFeedback({ type: 'error', message: valResult.error || 'A quantidade de ajuste deve ser maior que zero.' });
      return;
    }
    const finalQty = valResult.quantity;

    if (tipoAjuste === 'AJUSTE_SAIDA' && currentBalance !== null && finalQty > currentBalance) {
      setFeedback({
        type: 'error',
        message: `Ajuste negativo maior que o saldo atual (${currentBalance}). O estoque não pode ficar negativo.`,
      });
      return;
    }
    if (!motivo.trim()) {
      setFeedback({ type: 'error', message: 'O motivo do ajuste é obrigatório para auditoria.' });
      return;
    }

    try {
      setSubmitting(true);
      setFeedback(null);

      const res = await fetch('/api/estoque/ajustes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: selectedProductId,
          warehouse_id: selectedWarehouseId,
          location_id: selectedLocationId,
          tipo: tipoAjuste,
          quantidade: finalQty,
          motivo,
          observacao,
          idempotency_key: `AJU-${selectedProductId}-${Date.now()}`,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Erro ao processar ajuste.' });
        return;
      }

      setFeedback({
        type: 'success',
        message: `Ajuste ${tipoAjuste === 'AJUSTE_ENTRADA' ? 'positivo (+)' : 'negativo (-)'} de ${formatLocaleQuantity(finalQty, selectedProduct?.unidade)} ${selectedProduct?.unidade || 'UN'} registrado com sucesso!`,
        details: {
          anterior: data.saldo_anterior,
          posterior: data.saldo_posterior,
        },
      });

      setQuantidade('');
      setObservacao('');
      setCurrentBalance(data.saldo_posterior);
    } catch {
      setFeedback({ type: 'error', message: 'Erro na conexão com o servidor.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout requiredPermission="STOCK_ADJUST">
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
            <SlidersHorizontal className="w-5 h-5 text-indigo-600" />
            Ajuste Operacional de Estoque
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Correção pontual de saldo físico por avaria, divergência de contagem ou erro operacional com justificativa auditada.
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
        ) : (
          <form onSubmit={handleSubmit} className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3.5">
            {/* 1. Depósito e Localização */}
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                1. Localização Física do Item
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Depósito <span className="text-rose-500">*</span>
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
                    Localização Física <span className="text-rose-500">*</span>
                  </label>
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
                </div>
              </div>
            </div>

            {/* 2. Seleção de Produto */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                2. Produto a Ajustar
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
                    Produto <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="" disabled>Selecione um produto...</option>
                    {filteredProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome} — SKU: {p.sku} [{p.unidade}]
                      </option>
                    ))}
                  </select>
                </div>

                {selectedProduct && currentBalance !== null && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs">
                    <span className="text-slate-600">Saldo físico atual na localização:</span>
                    <strong className="text-slate-900 text-sm">
                      {currentBalance} {selectedProduct.unidade}
                    </strong>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Direção do Ajuste e Quantidade */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                3. Parâmetros do Ajuste
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Tipo do Ajuste <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTipoAjuste('AJUSTE_ENTRADA')}
                      className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                        tipoAjuste === 'AJUSTE_ENTRADA'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      + Ajuste Positivo (Entrada)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTipoAjuste('AJUSTE_SAIDA')}
                      className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                        tipoAjuste === 'AJUSTE_SAIDA'
                          ? 'bg-rose-50 text-rose-700 border-rose-300 shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      - Ajuste Negativo (Saída)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Quantidade de Ajuste <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode={isDiscrete ? 'numeric' : 'decimal'}
                      required
                      value={quantidade}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (isDiscrete) {
                          if (/^[0-9]*$/.test(val)) {
                            setQuantidade(val);
                          }
                        } else {
                          if (/^[0-9.,]*$/.test(val)) {
                            setQuantidade(val);
                          }
                        }
                      }}
                      placeholder={isDiscrete ? 'Ex: 10 (apenas número inteiro)' : 'Ex: 5 ou 9,001 (até 3 decimais)'}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-base font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500"
                    />
                    <span className="text-sm font-semibold text-slate-500 px-3 py-2 bg-slate-100 rounded-lg border border-slate-200">
                      {selectedProduct?.unidade || 'UN'}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 mt-1">
                    {isDiscrete ? (
                      <span className="text-slate-600 font-medium">ℹ️ Unidade discreta ({selectedProduct?.unidade || 'UN'}) aceita apenas números inteiros.</span>
                    ) : (
                      <span className="text-slate-600 font-medium">ℹ️ Unidade de medida ({selectedProduct?.unidade || 'KG'}) permite até 3 casas decimais.</span>
                    )}
                  </p>

                  {isNegativeExceeded && (
                    <p className="text-xs font-semibold text-rose-600 mt-1">
                      ⚠️ O ajuste negativo não pode ser maior que o saldo atual.
                    </p>
                  )}

                  {!isNegativeExceeded && parseLocaleQuantity(quantidade) > 0 && currentBalance !== null && (
                    <p className="text-xs text-indigo-700 mt-1">
                      Saldo resultante:{' '}
                      <strong>
                        {formatLocaleQuantity(
                          tipoAjuste === 'AJUSTE_ENTRADA'
                            ? currentBalance + qtyNum
                            : currentBalance - qtyNum,
                          selectedProduct?.unidade
                        )}
                      </strong>{' '}
                      {selectedProduct?.unidade}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Motivo Obrigatório <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Ajuste por Divergência">Ajuste por Divergência</option>
                    <option value="Ajuste por Avaria / Quebra">Ajuste por Avaria / Quebra</option>
                    <option value="Erro de Cadastro / Lançamento">Erro de Cadastro / Lançamento</option>
                    <option value="Ajuste Operacional">Ajuste Operacional</option>
                    <option value="Outros">Outros</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Justificativa / Observação Detalhada
                  </label>
                  <input
                    type="text"
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                    placeholder="Descreva o que motivou a necessidade deste ajuste..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Ações */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <Link
                href="/estoque"
                className="px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg text-sm hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </Link>
              <button
                type="submit"
                disabled={submitting || isNegativeExceeded}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Registrar Ajuste de Estoque
              </button>
            </div>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
