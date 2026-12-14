'use client';

import React, { useState, useEffect } from 'react';
import { 
  Camera, 
  Search, 
  Barcode, 
  CheckCircle2, 
  AlertTriangle, 
  Package, 
  ArrowRight, 
  RefreshCw, 
  Warehouse, 
  MapPin, 
  History, 
  Check, 
  X, 
  HelpCircle, 
  ShieldCheck,
  Smartphone,
  FileSpreadsheet
} from 'lucide-react';
import { 
  InventoryDivergenceReason, 
  INVENTORY_REASON_LABELS, 
  INVENTORY_REASON_DETAILS 
} from '@/lib/db/types';
import { MobileBarcodeScanner } from '@/components/mobile/MobileBarcodeScanner';
import { mobileFeedback } from '@/lib/mobile/audio';

interface ProductCountData {
  product: {
    id: string;
    nome: string;
    sku: string;
    codigo_barras?: string;
    unidade: string;
    custo: number;
    preco_venda: number;
  };
  warehouse: {
    id: string;
    nome: string;
    codigo: string;
  };
  location: {
    id: string;
    codigo: string;
    nome: string;
  };
  quantidade_sistema: number;
  ultima_contagem?: {
    data: string;
    quantidade_contada?: number;
    diferenca?: number;
    motivo?: InventoryDivergenceReason;
    motivo_label?: string;
    contado_por?: string;
  } | null;
}

interface RecentCountItem {
  id: string;
  product_id: string;
  product_nome: string;
  sku: string;
  unidade: string;
  warehouse_nome: string;
  location_codigo: string;
  quantidade_sistema: number;
  quantidade_contada: number;
  diferenca: number;
  motivo_divergencia?: InventoryDivergenceReason;
  motivo_label?: string;
  observacao?: string;
  contado_por_nome: string;
  contado_em: string;
}

export function MobileInventoryCard({
  initialProductId,
  onCountSuccess
}: {
  initialProductId?: string;
  onCountSuccess?: () => void;
}) {
  // Busca e Seleção do Produto
  const [searchInput, setSearchInput] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Produto Ativo em Contagem
  const [itemData, setItemData] = useState<ProductCountData | null>(null);
  const [countedQty, setCountedQty] = useState<number | string>('');
  const [hasConfirmedInput, setHasConfirmedInput] = useState(false);

  // Motivo da Divergência
  const [selectedReason, setSelectedReason] = useState<InventoryDivergenceReason>('PERDA');
  const [observation, setObservation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Mensagem de Feedback e Histórico Recente
  const [feedbackResult, setFeedbackResult] = useState<any | null>(null);
  const [recentCounts, setRecentCounts] = useState<RecentCountItem[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(false);

  const fetchProduct = async (identifier: string) => {
    if (!identifier.trim()) return;
    setSearching(true);
    setSearchError(null);
    setFeedbackResult(null);

    try {
      const res = await fetch(`/api/operador/inventario/produto?busca=${encodeURIComponent(identifier.trim())}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Produto não encontrado');
      }

      setItemData(data);
      // Sugere contagem inicial como vazia ou zero para contagem ativa
      setCountedQty('');
      setHasConfirmedInput(false);
      setSelectedReason('PERDA');
      setObservation('');
      mobileFeedback.info();
    } catch (err: any) {
      setSearchError(err.message || 'Erro ao carregar produto');
      mobileFeedback.error();
    } finally {
      setSearching(false);
    }
  };

  const loadRecentCounts = async () => {
    try {
      setLoadingRecent(true);
      const res = await fetch('/api/operador/inventario/historico?limit=10');
      const data = await res.json();
      if (res.ok && data.items) {
        setRecentCounts(data.items);
      }
    } catch {
      // silencioso
    } finally {
      setLoadingRecent(false);
    }
  };

  useEffect(() => {
    loadRecentCounts();
    if (initialProductId) {
      fetchProduct(initialProductId);
    }
  }, [initialProductId]);

  // Cálculos de Divergência
  const sistemaQty = itemData ? itemData.quantidade_sistema : 0;
  const numericCounted = countedQty === '' ? 0 : Number(countedQty);
  const diferenca = numericCounted - sistemaQty;
  const temDivergencia = hasConfirmedInput && diferenca !== 0;
  const contagemIgual = hasConfirmedInput && diferenca === 0;

  // Ajustadores rápidos
  const adjustQty = (delta: number) => {
    const current = typeof countedQty === 'number' ? countedQty : Number(countedQty) || 0;
    const nextVal = Math.max(0, current + delta);
    setCountedQty(nextVal);
    setHasConfirmedInput(true);
    mobileFeedback.click();
  };

  const handleConfirmPreCount = () => {
    if (countedQty === '') {
      setSearchError('Por favor, informe a quantidade contada fisicamente');
      return;
    }
    setHasConfirmedInput(true);
    setSearchError(null);

    if (diferenca === 0) {
      // Se não há divergência, pode salvar direto
      handleSubmitFinalCount();
    } else {
      // Se tem divergência, toca som de atenção
      mobileFeedback.warning();
    }
  };

  const handleSubmitFinalCount = async () => {
    if (!itemData) return;
    setSubmitting(true);
    setSearchError(null);

    try {
      const payload = {
        product_id: itemData.product.id,
        warehouse_id: itemData.warehouse.id,
        location_id: itemData.location.id,
        quantidade_contada: Number(countedQty),
        motivo_divergencia: diferenca !== 0 ? selectedReason : undefined,
        observacao: observation.trim() || undefined
      };

      const res = await fetch('/api/operador/inventario/contar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao salvar contagem');
      }

      setFeedbackResult(data);
      mobileFeedback.success();

      // Recarrega histórico recente
      loadRecentCounts();

      // Limpa dados para próximo item
      setItemData(null);
      setSearchInput('');
      setCountedQty('');
      setHasConfirmedInput(false);

      if (onCountSuccess) onCountSuccess();
    } catch (err: any) {
      setSearchError(err.message || 'Erro ao registrar contagem');
      mobileFeedback.error();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 max-w-md mx-auto">
      {/* Header do Módulo Mobile */}
      <div className="bg-[#0B1B2D] border border-slate-700/80 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[#FF5F15]/15 border border-[#FF5F15]/30 rounded-xl text-[#FF7A38]">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-[#FF7A38] uppercase tracking-wider block">
                Operação Ágil Sem Papel
              </span>
              <h1 className="text-lg font-black text-white tracking-tight">
                INVENTÁRIO PELO CELULAR
              </h1>
            </div>
          </div>
          <button
            onClick={() => setScannerOpen(true)}
            className="p-2.5 bg-[#FF5F15] hover:bg-[#EA580C] text-white rounded-xl shadow-md transition active:scale-95"
            title="Abrir Scanner de Câmera"
          >
            <Camera className="w-5 h-5" />
          </button>
        </div>

        {/* Input de Busca / Bipagem de Código de Barras */}
        <div className="mt-3.5 flex gap-2">
          <div className="relative flex-1">
            <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Bipar código ou digitar SKU / Nome..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchProduct(searchInput)}
              className="w-full pl-9 pr-3 py-2.5 bg-[#081320] border border-slate-700 rounded-xl text-white text-xs placeholder:text-slate-500 font-medium focus:outline-hidden focus:border-[#FF5F15]"
            />
          </div>
          <button
            onClick={() => fetchProduct(searchInput)}
            disabled={searching || !searchInput.trim()}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition"
          >
            {searching ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>Buscar</span>
          </button>
        </div>

        {searchError && (
          <div className="mt-2.5 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{searchError}</span>
          </div>
        )}
      </div>

      {/* Feedback de Sucesso Imediato da Última Contagem */}
      {feedbackResult && (
        <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-2xl p-4 shadow-xl animate-in fade-in duration-200 text-xs space-y-2">
          <div className="flex items-center justify-between text-emerald-400 font-bold">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Contagem Salva com Sucesso!</span>
            </div>
            <button
              onClick={() => setFeedbackResult(null)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-slate-300 leading-relaxed font-medium">
            {feedbackResult.mensagem}
          </p>
          <div className="pt-2 border-t border-emerald-500/15 flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span>{feedbackResult.product_nome}</span>
            <span>Novo Saldo: <strong className="text-white">{feedbackResult.quantidade_contada} {feedbackResult.unidade}</strong></span>
          </div>
        </div>
      )}

      {/* CARD DO PRODUTO ATIVO (DESIGN EXATO DA DOR 3) */}
      {itemData ? (
        <div className="bg-[#0B1B2D] border border-slate-700 rounded-2xl p-5 space-y-5 shadow-2xl animate-in zoom-in-95 duration-150">
          {/* Identificação do Produto */}
          <div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-mono bg-slate-800 text-amber-300 px-2 py-0.5 rounded border border-slate-700">
                SKU: {itemData.product.sku}
              </span>
              <span className="flex items-center gap-1 text-slate-400">
                <MapPin className="w-3 h-3 text-[#FF5F15]" />
                {itemData.warehouse.nome} ({itemData.location.codigo})
              </span>
            </div>

            <div className="mt-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Produto:
              </span>
              <h2 className="text-xl font-black text-white leading-tight">
                {itemData.product.nome}
              </h2>
            </div>
          </div>

          {/* Quadro de Contagem: Sistema vs Contado */}
          <div className="bg-[#081320] border border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3 items-center">
              {/* Sistema */}
              <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-xl">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Sistema:
                </span>
                <div className="text-3xl font-black text-blue-400 mt-1">
                  {itemData.quantidade_sistema}
                  <span className="text-xs font-normal text-slate-500 ml-1">
                    {itemData.product.unidade}
                  </span>
                </div>
              </div>

              {/* Contado */}
              <div className="p-3 bg-slate-900/90 border-2 border-[#FF5F15]/50 rounded-xl">
                <span className="text-[11px] font-bold text-[#FF7A38] uppercase tracking-wider block">
                  Contado:
                </span>
                <div className="flex items-center mt-1">
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={countedQty}
                    onChange={(e) => {
                      setCountedQty(e.target.value);
                      setHasConfirmedInput(true);
                    }}
                    className="w-full text-3xl font-black text-white bg-transparent border-none p-0 focus:outline-hidden font-mono"
                  />
                  <span className="text-xs font-normal text-slate-500 shrink-0">
                    {itemData.product.unidade}
                  </span>
                </div>
              </div>
            </div>

            {/* Teclado de Botões Rápidos */}
            <div className="grid grid-cols-4 gap-1.5">
              <button
                onClick={() => adjustQty(-10)}
                className="py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-lg text-xs"
              >
                -10
              </button>
              <button
                onClick={() => adjustQty(-1)}
                className="py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-lg text-xs"
              >
                -1
              </button>
              <button
                onClick={() => adjustQty(+1)}
                className="py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-lg text-xs"
              >
                +1
              </button>
              <button
                onClick={() => adjustQty(+10)}
                className="py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-lg text-xs"
              >
                +10
              </button>
            </div>
          </div>

          {/* Botão Primário: [ CONFIRMAR ] */}
          {!hasConfirmedInput && (
            <button
              onClick={handleConfirmPreCount}
              disabled={countedQty === ''}
              className="w-full py-4 bg-[#FF5F15] hover:bg-[#EA580C] disabled:opacity-40 text-white font-black rounded-xl text-sm tracking-wider uppercase flex items-center justify-center gap-2 shadow-lg shadow-[#FF5F15]/20 active:scale-98 transition"
            >
              <span>[ CONFIRMAR ]</span>
            </button>
          )}

          {/* Painel de Divergência Calculada */}
          {hasConfirmedInput && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Badge de Divergência */}
              <div className={`p-4 rounded-xl border flex items-center justify-between ${
                diferenca === 0 
                  ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-400' 
                  : diferenca < 0 
                  ? 'bg-rose-950/30 border-rose-500/30 text-rose-400' 
                  : 'bg-amber-950/30 border-amber-500/30 text-amber-400'
              }`}>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider block opacity-75">
                    Resultado da Contagem
                  </span>
                  <div className="text-xl font-black mt-0.5">
                    Divergência: {diferenca > 0 ? `+${diferenca}` : diferenca} {itemData.product.unidade}
                  </div>
                </div>
                <div>
                  {diferenca === 0 ? (
                    <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 rounded-full text-xs font-bold border border-emerald-500/30 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      100% Bateu!
                    </span>
                  ) : diferenca < 0 ? (
                    <span className="px-2.5 py-1 bg-rose-500/20 text-rose-300 rounded-full text-xs font-bold border border-rose-500/30">
                      Falta de Estoque
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 bg-amber-500/20 text-amber-300 rounded-full text-xs font-bold border border-amber-500/30">
                      Sobra no Físico
                    </span>
                  )}
                </div>
              </div>

              {/* SELEÇÃO DO MOTIVO DA DIVERGÊNCIA */}
              {temDivergencia && (
                <div className="space-y-3 bg-[#081320] p-4 rounded-2xl border border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      Motivo:
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Obrigatório para auditoria
                    </span>
                  </div>

                  <div className="space-y-2">
                    {(Object.keys(INVENTORY_REASON_LABELS) as InventoryDivergenceReason[]).map((reasonKey) => {
                      const isSelected = selectedReason === reasonKey;
                      return (
                        <label
                          key={reasonKey}
                          onClick={() => {
                            setSelectedReason(reasonKey);
                            mobileFeedback.click();
                          }}
                          className={`flex items-start gap-3 p-3 rounded-xl border text-xs cursor-pointer transition ${
                            isSelected 
                              ? 'bg-[#FF5F15]/15 border-[#FF5F15] text-white shadow-xs' 
                              : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-900'
                          }`}
                        >
                          <input
                            type="radio"
                            name="inventoryReason"
                            checked={isSelected}
                            onChange={() => setSelectedReason(reasonKey)}
                            className="mt-0.5 accent-[#FF5F15]"
                          />
                          <div>
                            <div className="font-bold flex items-center gap-1.5">
                              <span>{INVENTORY_REASON_LABELS[reasonKey]}</span>
                            </div>
                            <span className="text-[11px] text-slate-400 block mt-0.5">
                              {INVENTORY_REASON_DETAILS[reasonKey]}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  {/* Observação Adicional */}
                  <div>
                    <input
                      type="text"
                      placeholder="Observação complementar (opcional)..."
                      value={observation}
                      onChange={(e) => setObservation(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs placeholder:text-slate-500 focus:outline-hidden focus:border-[#FF5F15]"
                    />
                  </div>
                </div>
              )}

              {/* Botão de Confirmação Definitiva */}
              <div className="flex gap-2">
                <button
                  onClick={() => setHasConfirmedInput(false)}
                  className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
                >
                  Alterar
                </button>
                <button
                  onClick={handleSubmitFinalCount}
                  disabled={submitting}
                  className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition active:scale-98"
                >
                  {submitting ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  <span>
                    {diferenca === 0 
                      ? 'Salvar Contagem 100% Precisa' 
                      : 'Confirmar Ajuste & Gerar Histórico'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Empty State / Instrução Rápida */
        <div className="p-8 text-center bg-[#0B1B2D] border border-slate-800 rounded-2xl space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FF5F15]/10 border border-[#FF5F15]/20 flex items-center justify-center text-[#FF7A38]">
            <Barcode className="w-7 h-7" />
          </div>
          <h3 className="text-sm font-bold text-white">
            Nenhum Produto em Contagem
          </h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
            BiPe o código de barras de qualquer item na prateleira ou digite o SKU acima para iniciar a conferência imediata.
          </p>
          <button
            onClick={() => setScannerOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#FF5F15] hover:bg-[#EA580C] text-white font-bold rounded-xl text-xs shadow-md transition active:scale-95"
          >
            <Camera className="w-4 h-4" />
            <span>Abrir Câmera do Celular</span>
          </button>
        </div>
      )}

      {/* HISTÓRICO RECENTE DE CONTAGENS MOBILE */}
      <div className="bg-[#0B1B2D] border border-slate-700/80 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-[#FF5F15]" />
            <span>Últimas Contagens Registradas</span>
          </h3>
          <button
            onClick={loadRecentCounts}
            className="p-1 rounded-md text-slate-400 hover:text-white"
            title="Atualizar Histórico"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {loadingRecent ? (
          <div className="py-6 text-center text-xs text-slate-400">
            Carregando histórico...
          </div>
        ) : recentCounts.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            Nenhuma contagem registrada recentemente neste aparelho.
          </div>
        ) : (
          <div className="space-y-2">
            {recentCounts.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-xl bg-[#081320] border border-slate-800 text-xs flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-white line-clamp-1">
                    {item.product_nome}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                    <span className="font-mono text-slate-300">{item.sku}</span>
                    <span>•</span>
                    <span>Sistema: {item.quantidade_sistema}</span>
                    <span>•</span>
                    <span>Contado: <strong className="text-white">{item.quantidade_contada}</strong></span>
                  </div>
                </div>

                <div className="text-right shrink-0 ml-2">
                  {item.diferenca === 0 ? (
                    <span className="inline-block px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold rounded text-[10px]">
                      0 (100% OK)
                    </span>
                  ) : (
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                      item.diferenca < 0 
                        ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' 
                        : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                    }`}>
                      {item.diferenca > 0 ? `+${item.diferenca}` : item.diferenca} ({item.motivo_label || 'Ajuste'})
                    </span>
                  )}
                  <div className="text-[9px] text-slate-500 mt-0.5">
                    {new Date(item.contado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Leitor de Código de Barras pela Câmera */}
      <MobileBarcodeScanner
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={(barcode: string) => {
          setScannerOpen(false);
          setSearchInput(barcode);
          fetchProduct(barcode);
        }}
        title="Bipar Produto para Inventário"
        description="Aponte a câmera para o código de barras ou etiqueta do produto"
      />
    </div>
  );
}
