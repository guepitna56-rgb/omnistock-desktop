'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  Globe, 
  Store, 
  ShoppingBag, 
  ServerOff, 
  Sparkles, 
  RefreshCw, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Clock, 
  ArrowLeft, 
  ShieldCheck, 
  Zap, 
  Layers, 
  ArrowRight,
  Activity,
  Check,
  AlertOctagon,
  ExternalLink
} from 'lucide-react';
import { 
  IntegrationChannelHealth, 
  IntegrationHealthSummary, 
  IntegrationProductDiscrepancy 
} from '@/lib/db/types';

export default function IntegrationHealthPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState<IntegrationHealthSummary | null>(null);

  // Estados de ação
  const [syncingChannelId, setSyncingChannelId] = useState<string | null>(null);
  const [reconcilingProductId, setReconcilingProductId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' } | null>(null);

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetch('/api/integracoes/saude');
      if (!res.ok) throw new Error('Falha ao carregar saúde das integrações');
      const data = await res.json();
      setSummary(data);
    } catch (err) {
      console.error('Erro ao carregar dados de integração:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleForceChannelSync = async (channelId: string) => {
    setSyncingChannelId(channelId);
    try {
      const res = await fetch('/api/integracoes/saude', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'FORCE_CHANNEL_SYNC', channel_id: channelId })
      });
      const data = await res.json();
      if (res.ok) {
        setToastMessage({ text: data.message, type: 'success' });
        loadData(true);
      }
    } catch {
      setToastMessage({ text: 'Falha na comunicação com o gateway', type: 'info' });
    } finally {
      setSyncingChannelId(null);
    }
  };

  const handleReconcileProduct = async (productId: string) => {
    setReconcilingProductId(productId);
    try {
      const res = await fetch('/api/integracoes/saude', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RECONCILE_TO_CHANNELS', product_id: productId })
      });
      const data = await res.json();
      if (res.ok) {
        setToastMessage({ text: data.message, type: 'success' });
        loadData(true);
      }
    } catch {
      setToastMessage({ text: 'Falha ao propagar unificação de saldos', type: 'info' });
    } finally {
      setReconcilingProductId(null);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6 pb-12">
        {/* CABEÇALHO */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link 
                href="/estoque"
                className="text-slate-500 hover:text-slate-800 flex items-center gap-1 text-xs transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao Estoque
              </Link>
              <span className="text-slate-300">/</span>
              <span className="text-blue-700 text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-blue-600" /> Omnichannel & Sincronização
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center gap-3">
              <Activity className="w-7 h-7 text-blue-600" />
              Saúde das Integrações
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Monitoramento em tempo real do status de sincronização entre o estoque central, lojas físicas, e-commerce e marketplaces.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-xs text-xs font-medium flex items-center gap-2 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
              Testar Conexões Agora
            </button>
          </div>
        </div>

        {/* FEEDBACK TOAST */}
        {toastMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{toastMessage.text}</span>
            </div>
            <button onClick={() => setToastMessage(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
          </div>
        )}

        {/* QUADRO PRINCIPAL */}
        {summary && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            {/* CABEÇALHO DO QUADRO */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-5">
              <div>
                <span className="text-blue-700 text-xs font-bold uppercase tracking-wider block">
                  Status de Conectividade
                </span>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5 tracking-tight flex items-center gap-2">
                  INTEGRAÇÕES
                </h2>
              </div>

              {/* CARIMBO DA ÚLTIMA SINCRONIZAÇÃO SOLICITADO */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                <span>Última sincronização:</span>
                <strong className="text-slate-900 font-mono">{summary.ultima_sincronizacao_geral}</strong>
              </div>
            </div>

            {/* LISTA DOS 5 CANAIS COM OS STATUS E CORES */}
            <div className="space-y-3">
              {summary.canais.map((canal) => {
                const isSync = canal.status === 'SINCRONIZADO';
                const isPendente = canal.status === 'PENDENTE';
                const isOffline = canal.status === 'OFFLINE';
                const isSyncingThis = syncingChannelId === canal.id;

                return (
                  <div 
                    key={canal.id}
                    className={`p-4 rounded-xl border transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      isSync 
                        ? 'bg-slate-50/70 border-slate-200 hover:border-slate-300' 
                        : isPendente 
                        ? 'bg-amber-50/60 border-amber-200' 
                        : 'bg-rose-50/60 border-rose-200'
                    }`}
                  >
                    {/* CANAL & ÍCONE */}
                    <div className="flex items-center gap-3.5">
                      <div className={`w-3.5 h-3.5 rounded-full shrink-0 ${
                        isSync 
                          ? 'bg-emerald-500 shadow-xs' 
                          : isPendente 
                          ? 'bg-amber-500 animate-pulse' 
                          : 'bg-rose-500 animate-pulse'
                      }`} />

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">
                            {canal.nome}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            ({canal.canal})
                          </span>
                        </div>
                        {canal.mensagem_erro ? (
                          <span className="text-xs text-rose-600 block mt-0.5 font-medium">
                            {canal.mensagem_erro}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500 block mt-0.5">
                            {canal.produtos_sincronizados} produtos no catálogo • Latência: {canal.latencia_ms}ms
                          </span>
                        )}
                      </div>
                    </div>

                    {/* STATUS BADGE EXATO & AÇÃO */}
                    <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-200">
                      <span className={`px-3 py-1.5 rounded-lg text-xs font-bold tracking-wide ${
                        isSync 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                          : isPendente 
                          ? 'bg-amber-50 text-amber-700 border border-amber-200' 
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {canal.status_badge}
                      </span>

                      <button
                        onClick={() => handleForceChannelSync(canal.id)}
                        disabled={isSyncingThis}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                      >
                        <RefreshCw className={`w-3 h-3 ${isSyncingThis ? 'animate-spin text-blue-600' : ''}`} />
                        Sincronizar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* PAINEL DE CONCILIAÇÃO: RESOLUÇÃO DA DIVERGÊNCIA DE SALDOS ENTRE CANAIS */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <span className="text-rose-600 text-xs font-bold uppercase tracking-wider block">
                Detecção de Divergências Omnichannel
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">
                O Fim do &ldquo;Estoque Fantasma&rdquo; e Vendas Sem Produto Físico
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Quando cada canal mostra um saldo diferente (ex: Sistema 10, Mercado Livre 7, Loja Física 8, E-commerce 6), cancelamentos de vendas acontecem. Unifique em 1 clique:
              </p>
            </div>
          </div>

          {summary && summary.divergencias_destaque.length > 0 && (
            <div className="space-y-4">
              {summary.divergencias_destaque.map((item) => {
                const isReconcilingThis = reconcilingProductId === item.product_id;

                return (
                  <div 
                    key={item.product_id}
                    className="p-5 rounded-xl bg-slate-50/80 border border-slate-200 shadow-xs"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* PRODUTO */}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">
                            {item.nome}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] bg-rose-50 text-rose-700 font-bold border border-rose-200">
                            Divergência Ativa
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 font-mono block mt-0.5">
                          SKU: {item.sku}
                        </span>
                      </div>

                      {/* SALDOS EM CADA CANAL */}
                      <div className="flex flex-wrap items-center gap-2">
                        {/* OMNISTOCK (FONTE DA VERDADE) */}
                        <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-center min-w-[90px]">
                          <span className="text-[10px] text-blue-700 font-bold block uppercase">
                            OmniStock
                          </span>
                          <span className="text-lg font-bold text-slate-900">
                            {item.saldo_sistema} un
                          </span>
                          <span className="text-[9px] text-blue-600 block">Fonte Real</span>
                        </div>

                        {/* LOJA FÍSICA */}
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-center min-w-[85px] shadow-xs">
                          <span className="text-[10px] text-slate-500 font-bold block">Loja Física</span>
                          <span className="text-base font-bold text-slate-800">
                            {item.saldo_loja_fisica} un
                          </span>
                          <span className="text-[9px] text-rose-600 block font-medium">-2 diverg.</span>
                        </div>

                        {/* MERCADO LIVRE */}
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-center min-w-[85px] shadow-xs">
                          <span className="text-[10px] text-slate-500 font-bold block">Mercado Livre</span>
                          <span className="text-base font-bold text-slate-800">
                            {item.saldo_mercado_livre} un
                          </span>
                          <span className="text-[9px] text-rose-600 block font-medium">-3 diverg.</span>
                        </div>

                        {/* E-COMMERCE */}
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-center min-w-[85px] shadow-xs">
                          <span className="text-[10px] text-slate-500 font-bold block">E-commerce</span>
                          <span className="text-base font-bold text-slate-800">
                            {item.saldo_ecommerce} un
                          </span>
                          <span className="text-[9px] text-rose-600 block font-medium">-4 diverg.</span>
                        </div>

                        {/* SHOPEE */}
                        {item.saldo_shopee !== undefined && (
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-center min-w-[85px] shadow-xs">
                            <span className="text-[10px] text-slate-500 font-bold block">Shopee</span>
                            <span className="text-base font-bold text-slate-800">
                              {item.saldo_shopee} un
                            </span>
                            <span className="text-[9px] text-amber-600 block font-medium">-1 diverg.</span>
                          </div>
                        )}
                      </div>

                      {/* BOTÃO PARA UNIFICAR COM 1 CLIQUE */}
                      <button
                        onClick={() => handleReconcileProduct(item.product_id)}
                        disabled={isReconcilingThis}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center justify-center gap-2 transition shadow-xs shrink-0 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        {isReconcilingThis 
                          ? 'Propagando...' 
                          : `Unificar Canais para ${item.saldo_sistema} un`
                        }
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
