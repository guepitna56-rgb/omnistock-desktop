'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  ArrowUpCircle, 
  Search, 
  Barcode, 
  Warehouse, 
  Layers, 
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

export default function SaidaEstoquePage() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);

  // Formulário
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [motivo, setMotivo] = useState('Consumo Interno / Amostra');
  const [observacao, setObservacao] = useState('');
  const [referencia, setReferencia] = useState('');

  // Saldo disponível atual
  const [currentBalance, setCurrentBalance] = useState<number | null>(null);

  // Estados operacionais
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string; details?: any } | null>(null);

  // Busca rápida de produto
  const [productSearch, setProductSearch] = useState('');

  // Confirmação
  const [confirmOpen, setConfirmOpen] = useState(false);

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
        setFeedback({ type: 'error', message: 'Erro ao carregar catálogo e depósitos.' });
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
  const selectedWh = warehouses.find((w) => w.id === selectedWarehouseId);
  const selectedLoc = locations.find((l) => l.id === selectedLocationId);

  const filteredProducts = products.filter((p) => {
    if (!productSearch.trim()) return true;
    const term = productSearch.toLowerCase();
    return (
      p.nome.toLowerCase().includes(term) ||
      p.sku.toLowerCase().includes(term) ||
      (p.codigo_barras && p.codigo_barras.toLowerCase().includes(term))
    );
  });

  const qtyNum = parseLocaleQuantity(quantidade);
  const isInsufficient = currentBalance !== null && (currentBalance === 0 || qtyNum > currentBalance);

  const handlePreSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProductId || !selectedWarehouseId || !selectedLocationId) {
      setFeedback({ type: 'error', message: 'Preencha todos os campos obrigatórios.' });
      return;
    }
    const valResult = validateQuantityForUnit(quantidade, selectedProduct?.unidade);
    if (!valResult.valid) {
      setFeedback({ type: 'error', message: valResult.error || 'Informe uma quantidade válida maior que zero.' });
      return;
    }
    const finalQty = valResult.quantity;

    if (currentBalance !== null && (currentBalance === 0 || finalQty > currentBalance)) {
      setFeedback({
        type: 'error',
        message: `Quantidade insuficiente em estoque. Saldo disponível: ${currentBalance}, tentativa de retirada: ${finalQty}.`,
      });
      return;
    }

    setConfirmOpen(true);
  };

  const handleConfirmExit = async () => {
    setConfirmOpen(false);

    const valResult = validateQuantityForUnit(quantidade, selectedProduct?.unidade);
    if (!valResult.valid) {
      setFeedback({ type: 'error', message: valResult.error || 'Quantidade inválida.' });
      return;
    }
    const finalQty = valResult.quantity;

    try {
      setSubmitting(true);
      setFeedback(null);

      const res = await fetch('/api/estoque/saida', {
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
          idempotency_key: `SAI-${selectedProductId}-${Date.now()}`,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Erro ao registrar saída de estoque.' });
        return;
      }

      setFeedback({
        type: 'success',
        message: `Saída de ${formatLocaleQuantity(finalQty, selectedProduct?.unidade)} ${selectedProduct?.unidade || 'UN'} confirmada com sucesso!`,
        details: {
          anterior: data.saldo_anterior,
          posterior: data.saldo_posterior,
        },
      });

      setQuantidade('');
      setObservacao('');
      setReferencia('');
      setCurrentBalance(data.saldo_posterior);
    } catch {
      setFeedback({ type: 'error', message: 'Erro na conexão com o servidor.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout requiredPermission="STOCK_EXIT">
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
            <ArrowUpCircle className="w-5 h-5 text-rose-600" />
            Saída Manual de Estoque
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Registre baixas e saídas operacionais. O sistema bloqueia tentativas de retirada que excedam o saldo disponível.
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
          <form onSubmit={handlePreSubmit} className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3.5">
            {/* 1. Seleção de Depósito e Localização */}
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                1. Origem Física da Retirada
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

            {/* 2. Seleção do Produto */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                2. Produto a Retirar
              </h3>

              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Filtrar por Nome, SKU ou Código de Barras..."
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

                {/* Exibição do Saldo Atual com Validação Visual */}
                {selectedProduct && currentBalance !== null && (
                  <div
                    className={`p-4 rounded-xl border flex items-center justify-between ${
                      currentBalance === 0
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : isInsufficient
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5" />
                      <span className="text-sm font-medium">Saldo físico nesta localização:</span>
                    </div>
                    <span className="text-lg font-bold">
                      {currentBalance} {selectedProduct.unidade}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Quantidade e Motivo */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                3. Dados da Saída
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Quantidade a Retirar <span className="text-rose-500">*</span>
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
                      className={`w-full px-3 py-2 border rounded-lg text-base font-bold text-slate-900 focus:ring-2 ${
                        isInsufficient
                          ? 'border-rose-400 focus:ring-rose-500 text-rose-900'
                          : 'border-slate-300 focus:ring-rose-500'
                      }`}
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

                  {isInsufficient && (
                    <p className="text-xs font-semibold text-rose-600 mt-1">
                      ⚠️ Quantidade insuficiente em estoque. O saldo não pode ficar negativo.
                    </p>
                  )}

                  {!isInsufficient && parseLocaleQuantity(quantidade) > 0 && currentBalance !== null && (
                    <p className="text-xs text-slate-500 mt-1">
                      Saldo restante estimado:{' '}
                      <strong>{formatLocaleQuantity(currentBalance - qtyNum, selectedProduct?.unidade)}</strong>{' '}
                      {selectedProduct?.unidade}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Motivo da Saída <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Consumo Interno / Amostra">Consumo Interno / Amostra</option>
                    <option value="Descarte / Vencimento">Descarte / Vencimento</option>
                    <option value="Baixa por Sinistro">Baixa por Sinistro</option>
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
                    placeholder="Ex: Requisição 789, Protocolo 12..."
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
                    placeholder="Ex: Mercadoria retirada para inspeção de qualidade"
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
                disabled={submitting || isInsufficient || currentBalance === 0}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Registrar Saída de Estoque
              </button>
            </div>
          </form>
        )}

        {/* Modal de Confirmação Explicita (Requisito 41) */}
        {confirmOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-4 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-full bg-rose-100 text-rose-600">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Confirmar Saída Física</h3>
                  <p className="text-xs text-slate-500">Esta operação é definitiva e altera o saldo físico.</p>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1.5 text-slate-700">
                <p>
                  <strong>Produto:</strong> {selectedProduct?.nome} ({selectedProduct?.sku})
                </p>
                <p>
                  <strong>Quantidade a retirar:</strong>{' '}
                  <span className="font-bold text-rose-600">
                    {qtyNum} {selectedProduct?.unidade}
                  </span>
                </p>
                <p>
                  <strong>Depósito:</strong> {selectedWh?.nome} ({selectedWh?.codigo})
                </p>
                <p>
                  <strong>Localização:</strong> {selectedLoc?.codigo}
                </p>
                <p>
                  <strong>Saldo pós-saída:</strong> {currentBalance! - qtyNum} {selectedProduct?.unidade}
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg text-xs hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmExit}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-medium rounded-lg text-xs shadow-sm cursor-pointer"
                >
                  Sim, Confirmar Saída
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
