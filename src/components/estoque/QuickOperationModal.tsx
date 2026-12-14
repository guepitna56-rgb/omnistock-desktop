'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  X, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  SlidersHorizontal, 
  ArrowLeftRight, 
  Check, 
  Package, 
  Search, 
  Barcode, 
  Zap,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { StockEventType } from '@/lib/db/types';

interface QuickOperationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultProductId?: string;
}

export function QuickOperationModal({
  isOpen,
  onClose,
  onSuccess,
  defaultProductId
}: QuickOperationModalProps) {
  const [activeTab, setActiveTab] = useState<'ENTRADA' | 'SAIDA' | 'AJUSTE' | 'TRANSFERENCIA'>('ENTRADA');
  const [produtos, setProdutos] = useState<{ id: string; nome: string; sku: string; unidade: string }[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>(defaultProductId || '');
  const [quantidade, setQuantidade] = useState<number>(1);
  const [motivo, setMotivo] = useState<string>('Recebimento de mercadoria');
  const [documento, setDocumento] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; success: boolean } | null>(null);

  // Carrega produtos para seleção rápida
  useEffect(() => {
    if (isOpen) {
      fetch('/api/estoque/rastreabilidade')
        .then(res => res.json())
        .then(data => {
          if (data.produtos) {
            setProdutos(data.produtos);
            if (!selectedProductId && data.produtos.length > 0) {
              setSelectedProductId(defaultProductId || data.produtos[0].id);
            }
          }
        })
        .catch(() => {});
    }
  }, [isOpen, defaultProductId]);

  if (!isOpen) return null;

  const quickAmounts = [1, 5, 10, 20, 50, 100];

  const handleTabChange = (tab: 'ENTRADA' | 'SAIDA' | 'AJUSTE' | 'TRANSFERENCIA') => {
    setActiveTab(tab);
    if (tab === 'ENTRADA') setMotivo('Entrada de compra ou reposição');
    if (tab === 'SAIDA') setMotivo('Saída operacional para entrega ou venda');
    if (tab === 'AJUSTE') setMotivo('Ajuste operacional de avaria física');
    if (tab === 'TRANSFERENCIA') setMotivo('Transferência para veículo de entrega');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || quantidade <= 0) return;

    setLoading(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/estoque/ledger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo_evento: activeTab,
          product_id: selectedProductId,
          quantidade: activeTab === 'SAIDA' || activeTab === 'AJUSTE' ? -quantidade : quantidade,
          motivo,
          documento_referencia: documento || undefined
        })
      });

      const data = await res.json();
      if (res.ok) {
        setFeedback({
          text: `Sucesso! Evento ${data.event?.event_number} gravado no livro-razão imutável. Saldo atualizado.`,
          success: true
        });
        setTimeout(() => {
          if (onSuccess) onSuccess();
          onClose();
        }, 1200);
      } else {
        setFeedback({ text: data.error || 'Erro ao registrar operação.', success: false });
      }
    } catch {
      setFeedback({ text: 'Falha de comunicação com o servidor.', success: false });
    } finally {
      setLoading(false);
    }
  };

  const selectedProdObj = produtos.find(p => p.id === selectedProductId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-[#0B1528] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* CABEÇALHO */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Operação Expressa de Estoque
              </h2>
              <span className="text-[11px] text-gray-400">
                Poucos cliques • Gravação instantânea no Livro-Razão
              </span>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ABAS DAS OPERAÇÕES CANÔNICAS */}
        <div className="grid grid-cols-4 p-2 bg-gray-950/60 border-b border-gray-800 gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => handleTabChange('ENTRADA')}
            className={`py-2 px-1 rounded-lg font-bold flex flex-col items-center gap-1 transition ${
              activeTab === 'ENTRADA'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-white hover:bg-gray-900'
            }`}
          >
            <ArrowDownCircle className="w-4 h-4 text-emerald-300" />
            Entrada
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('SAIDA')}
            className={`py-2 px-1 rounded-lg font-bold flex flex-col items-center gap-1 transition ${
              activeTab === 'SAIDA'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-white hover:bg-gray-900'
            }`}
          >
            <ArrowUpCircle className="w-4 h-4 text-red-300" />
            Saída
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('AJUSTE')}
            className={`py-2 px-1 rounded-lg font-bold flex flex-col items-center gap-1 transition ${
              activeTab === 'AJUSTE'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-white hover:bg-gray-900'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 text-amber-300" />
            Ajuste / Avaria
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('TRANSFERENCIA')}
            className={`py-2 px-1 rounded-lg font-bold flex flex-col items-center gap-1 transition ${
              activeTab === 'TRANSFERENCIA'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-white hover:bg-gray-900'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4 text-blue-300" />
            Transferência
          </button>
        </div>

        {/* FEEDBACK */}
        {feedback && (
          <div className={`p-3 text-xs font-semibold flex items-center gap-2 border-b ${
            feedback.success 
              ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200' 
              : 'bg-red-950/80 border-red-500/40 text-red-200'
          }`}>
            {feedback.success ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* FORMULÁRIO DE POUCOS CLIQUES */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* SELEÇÃO DO PRODUTO */}
          <div>
            <label className="text-xs font-bold text-gray-300 block mb-1.5">
              1. Selecione o Produto
            </label>
            {produtos.length === 0 ? (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center justify-between">
                <span>Nenhum produto cadastrado no catálogo.</span>
                <Link
                  href="/produtos"
                  onClick={onClose}
                  className="font-bold text-orange-400 hover:text-orange-300 underline"
                >
                  Cadastrar Produto &rarr;
                </Link>
              </div>
            ) : (
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-white text-xs font-medium focus:outline-none focus:border-orange-500"
              >
                {produtos.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.nome} ({p.sku})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* QUANTIDADE COM BOTÕES DE PREENCHIMENTO RÁPIDO */}
          <div>
            <label className="text-xs font-bold text-gray-300 block mb-1.5">
              2. Quantidade a {activeTab === 'ENTRADA' ? 'Entrar' : 'Movimentar'} ({selectedProdObj?.unidade || 'UN'})
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                value={quantidade}
                onChange={(e) => setQuantidade(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-32 px-4 py-2.5 rounded-xl bg-gray-950 border border-gray-700 text-center font-black text-xl text-white focus:outline-none focus:border-orange-500"
              />
              {/* BOTÕES RÁPIDOS (+1, +10, +50) */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {quickAmounts.map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setQuantidade(val)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition ${
                      quantidade === val
                        ? 'bg-orange-500 border-orange-400 text-white'
                        : 'bg-gray-900 border-gray-800 text-gray-300 hover:border-gray-600'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* MOTIVO SIMPLES */}
          <div>
            <label className="text-xs font-bold text-gray-300 block mb-1.5">
              3. Motivo da Operação
            </label>
            <input
              type="text"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ex: Recebimento de compra, faturamento, avaria..."
              className="w-full px-3 py-2 rounded-xl bg-gray-900 border border-gray-700 text-white text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          {/* DOCUMENTO / REFERÊNCIA OPCIONAL */}
          <div>
            <label className="text-[11px] font-semibold text-gray-400 block mb-1">
              Documento Relacionado (Opcional - NF-e / Pedido)
            </label>
            <input
              type="text"
              value={documento}
              onChange={(e) => setDocumento(e.target.value)}
              placeholder="Ex: NF-88912, PED-4089"
              className="w-full px-3 py-1.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          {/* BOTÃO DE CONFIRMAR OPERAÇÃO */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 px-4 rounded-xl font-black text-sm text-white flex items-center justify-center gap-2 transition shadow-lg ${
                activeTab === 'ENTRADA'
                  ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/30'
                  : activeTab === 'SAIDA'
                  ? 'bg-red-600 hover:bg-red-500 shadow-red-900/30'
                  : activeTab === 'AJUSTE'
                  ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-900/30'
                  : 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/30'
              }`}
            >
              <Check className="w-5 h-5" />
              {loading ? 'Gravando no Ledger...' : `Confirmar ${activeTab === 'ENTRADA' ? 'Entrada' : activeTab === 'SAIDA' ? 'Saída' : activeTab === 'AJUSTE' ? 'Ajuste' : 'Transferência'} (${quantidade} ${selectedProdObj?.unidade || 'UN'})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
