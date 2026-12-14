'use client';

import React, { useEffect, useState } from 'react';
import { 
  X, 
  History, 
  ArrowUpRight, 
  ArrowDownRight, 
  User, 
  Calendar, 
  Warehouse, 
  FileText, 
  RefreshCw,
  Package,
  AlertCircle
} from 'lucide-react';

interface ProductTimelineModalProps {
  productId: string | null;
  onClose: () => void;
}

export function ProductTimelineModal({ productId, onClose }: ProductTimelineModalProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) return;
    loadTimeline();
  }, [productId]);

  async function loadTimeline() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/estoque/produtos/${productId}/timeline`);
      if (!res.ok) throw new Error('Falha ao carregar extrato do produto');
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err?.message || 'Erro ao carregar movimentações');
    } finally {
      setLoading(false);
    }
  }

  if (!productId) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#0B1B2D] border border-slate-700 rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Top Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-[#081320]/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF5F15]/15 border border-[#FF5F15]/30 flex items-center justify-center text-[#FF7A38]">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                Extrato & Rastreabilidade de Estoque
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {data?.product ? `${data.product.nome} (SKU: ${data.product.sku})` : 'Carregando produto...'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
              <RefreshCw className="w-6 h-6 animate-spin text-[#FF5F15]" />
              <span className="text-xs font-semibold">Carregando linha do tempo...</span>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-red-950/30 border border-red-800 text-red-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!loading && data?.movimentacoes?.length === 0 && (
            <div className="py-12 text-center text-slate-400 text-xs">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
              Nenhuma movimentação física registrada para este produto ainda.
            </div>
          )}

          {!loading && data?.movimentacoes?.map((mov: any) => {
            const isEntry = mov.diferenca > 0 || mov.tipo.includes('ENTRADA');
            return (
              <div
                key={mov.id}
                className="p-4 rounded-2xl bg-[#081320] border border-slate-800 hover:border-slate-700 transition space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                      isEntry ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                    }`}>
                      {isEntry ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-white block">
                        {mov.motivo || mov.tipo}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Tipo: <strong className="font-mono text-slate-300">{mov.tipo}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className={`text-sm font-black font-mono ${
                      isEntry ? 'text-emerald-400' : 'text-red-400'
                    }`}>
                      {isEntry ? `+${mov.quantidade}` : `-${mov.quantidade}`}
                    </span>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {mov.saldo_anterior} ➔ {mov.saldo_posterior}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="truncate">Por: <strong>{mov.responsavel}</strong></span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Warehouse className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <span className="truncate">{mov.deposito} ({mov.localizacao})</span>
                  </div>

                  <div className="flex items-center gap-1.5 col-span-2 sm:col-span-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>{new Date(mov.data_hora).toLocaleString('pt-BR')}</span>
                  </div>
                </div>

                {mov.observacao && (
                  <div className="p-2 rounded-lg bg-slate-900/60 text-[11px] text-slate-300 border border-slate-800/60 italic">
                    "{mov.observacao}"
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-[#081320] flex items-center justify-between text-xs text-slate-400">
          <span>Total de registros auditados: <strong>{data?.total_movimentacoes || 0}</strong></span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
