'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calculator, 
  Plus, 
  Search, 
  Filter, 
  DollarSign, 
  FileText, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Trash2, 
  Printer, 
  Share2, 
  Copy, 
  Check, 
  ExternalLink, 
  ChevronDown, 
  Building2,
  Calendar,
  Layers,
  Percent,
  RefreshCw
} from 'lucide-react';
import { SaaSQuote, QuoteStatus } from '@/lib/db/types';
import PricingSimulatorModal from './PricingSimulatorModal';
import QuoteLetterheadModal from './QuoteLetterheadModal';
import QuoteProvisionModal from './QuoteProvisionModal';

interface SaaSQuoteMetrics {
  total_quotes: number;
  open_quotes: number;
  approved_quotes: number;
  rejected_quotes: number;
  expired_quotes: number;
  pipeline_mrr: number;
  pipeline_annual: number;
  total_converted_mrr: number;
  total_converted_annual: number;
  conversion_rate: number;
  avg_monthly_ticket: number;
}

interface QuotesTabProps {
  onRefreshRequired?: () => void;
}

const STATUS_CONFIG: Record<QuoteStatus, { label: string; bg: string; text: string; border: string }> = {
  RASCUNHO: {
    label: 'Rascunho',
    bg: 'bg-slate-800/80',
    text: 'text-slate-300',
    border: 'border-slate-700',
  },
  ENVIADO: {
    label: 'Enviado',
    bg: 'bg-blue-950/60',
    text: 'text-blue-400',
    border: 'border-blue-800',
  },
  APROVADO: {
    label: 'Aprovado',
    bg: 'bg-emerald-950/60',
    text: 'text-emerald-400',
    border: 'border-emerald-800',
  },
  RECUSADO: {
    label: 'Recusado',
    bg: 'bg-rose-950/60',
    text: 'text-rose-400',
    border: 'border-rose-800',
  },
  EXPIRADO: {
    label: 'Expirado',
    bg: 'bg-amber-950/60',
    text: 'text-amber-400',
    border: 'border-amber-800',
  },
};

export default function QuotesTab({ onRefreshRequired }: QuotesTabProps) {
  const [quotes, setQuotes] = useState<SaaSQuote[]>([]);
  const [metrics, setMetrics] = useState<SaaSQuoteMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modals state
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [selectedQuoteForDoc, setSelectedQuoteForDoc] = useState<SaaSQuote | null>(null);
  const [selectedQuoteForProvision, setSelectedQuoteForProvision] = useState<SaaSQuote | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Status dropdown per row
  const [openStatusDropdownId, setOpenStatusDropdownId] = useState<string | null>(null);

  // Notifications
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Carregar dados de Orçamentos da API
  const loadQuotesData = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await fetch('/api/saas/quotes');
      if (res.ok) {
        const data = await res.json();
        setQuotes(data.quotes || []);
        if (data.metrics) {
          setMetrics(data.metrics);
        }
      }
    } catch (err) {
      console.error('Erro ao carregar propostas:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadQuotesData();
  }, []);

  // Alterar Status via API
  const handleUpdateStatus = async (quoteId: string, newStatus: QuoteStatus) => {
    try {
      const res = await fetch(`/api/saas/quotes/${quoteId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Erro ao alterar status');
        return;
      }

      showToast(`Status atualizado para ${newStatus}!`);
      setOpenStatusDropdownId(null);
      await loadQuotesData(true);
      if (onRefreshRequired) onRefreshRequired();
    } catch (err) {
      alert('Falha ao comunicar com o servidor');
    }
  };

  // Excluir Proposta via API
  const handleDeleteQuote = async (quote: SaaSQuote) => {
    const ok = confirm(`Tem certeza que deseja excluir permanentemente o orçamento ${quote.quote_number} de "${quote.client_name}"?`);
    if (!ok) return;

    try {
      const res = await fetch(`/api/saas/quotes/${quote.id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Erro ao excluir orçamento');
        return;
      }

      showToast(`Orçamento ${quote.quote_number} excluído com sucesso.`);
      await loadQuotesData(true);
      if (onRefreshRequired) onRefreshRequired();
    } catch (err) {
      alert('Falha ao excluir orçamento');
    }
  };

  // Copiar link público
  const handleCopyLink = (quote: SaaSQuote) => {
    const url = typeof window !== 'undefined' 
      ? `${window.location.origin}/proposta/${quote.id}` 
      : `/proposta/${quote.id}`;

    navigator.clipboard.writeText(url);
    setCopiedId(quote.id);
    showToast(`Link público do orçamento ${quote.quote_number} copiado!`);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Filtragem dos orçamentos
  const filteredQuotes = useMemo(() => {
    return quotes.filter((q) => {
      const qSearch = search.toLowerCase().trim();
      const matchesSearch =
        !qSearch ||
        q.quote_number?.toLowerCase().includes(qSearch) ||
        q.client_name?.toLowerCase().includes(qSearch) ||
        q.client_trade_name?.toLowerCase().includes(qSearch) ||
        q.client_document?.includes(qSearch) ||
        q.city?.toLowerCase().includes(qSearch);

      const matchesStatus = statusFilter === 'all' || q.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [quotes, search, statusFilter]);

  const formatDate = (dStr?: string) => {
    if (!dStr) return '-';
    try {
      return new Date(dStr).toLocaleDateString('pt-BR');
    } catch {
      return dStr;
    }
  };

  return (
    <div className="mt-6 space-y-6">
      
      {/* Toast Notification */}
      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/90 border border-emerald-600 text-emerald-200 text-xs font-medium flex items-center justify-between shadow-xl">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMsg}</span>
          </div>
          <button onClick={() => setToastMsg(null)} className="text-emerald-400 hover:text-white">✕</button>
        </div>
      )}

      {/* 1. CARDS DE KPIS COMERCIAIS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* KPI 1: Pipeline em Negociação (MRR) */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-sm ring-1 ring-white/5 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Pipeline em Negociação</span>
            <DollarSign className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-amber-400 font-mono">
              R$ {(metrics?.pipeline_mrr ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-[11px] text-slate-400 font-medium">MRR aberto</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            {metrics?.open_quotes ?? 0} propostas em negociação
          </div>
        </div>

        {/* KPI 2: Total de Propostas Emitidas */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-sm ring-1 ring-white/5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Propostas Emitidas</span>
            <FileText className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-white font-mono">
              {metrics?.total_quotes ?? quotes.length}
            </span>
            <span className="text-xs text-indigo-400 font-medium">acumulado</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Ticket médio: R$ {(metrics?.avg_monthly_ticket ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 0 })}/mês
          </div>
        </div>

        {/* KPI 3: Propostas Aprovadas / Convertidas */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-sm ring-1 ring-white/5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Propostas Aprovadas</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-emerald-400 font-mono">
              {metrics?.approved_quotes ?? 0}
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Convertidas
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            R$ {(metrics?.total_converted_mrr ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} MRR gerado
          </div>
        </div>

        {/* KPI 4: Taxa de Conversão */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-sm ring-1 ring-white/5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Taxa de Conversão</span>
            <TrendingUp className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-cyan-400 font-mono">
              {(metrics?.conversion_rate ?? 0).toFixed(1)}%
            </span>
            <span className="text-xs text-slate-400">win rate</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            {metrics?.rejected_quotes ?? 0} recusadas • {metrics?.expired_quotes ?? 0} expiradas
          </div>
        </div>

        {/* Botão de Destaque / CTA Novo Orçamento */}
        <div className="bg-gradient-to-br from-[#FF5F15]/20 via-slate-900 to-[#0B1B2D] border border-[#FF5F15]/40 rounded-2xl p-4 flex flex-col justify-between shadow-lg shadow-orange-950/20">
          <div>
            <div className="flex items-center gap-1.5 text-[#FF7A38] font-bold text-xs uppercase tracking-wider">
              <Calculator className="w-4 h-4 text-[#FF7A38]" />
              <span>Precificação Dinâmica</span>
            </div>
            <p className="text-[11px] text-slate-300 mt-1 leading-snug">
              Crie uma simulação personalizada por volume e gere a proposta instantaneamente.
            </p>
          </div>

          <button
            onClick={() => setIsSimulatorOpen(true)}
            className="mt-3 w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-extrabold text-xs shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Novo Orçamento / Simulação</span>
          </button>
        </div>

      </div>

      {/* 2. BARRA DE BUSCA, FILTROS E AÇÕES */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
          <input
            type="text"
            placeholder="Buscar por Nº do Orçamento, Cliente, CNPJ, Cidade..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-950 text-xs text-slate-200 border border-slate-800 rounded-xl focus:outline-hidden focus:border-indigo-500 placeholder-slate-500 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-400 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 py-1.5 px-2.5 focus:outline-hidden focus:border-indigo-500"
            >
              <option value="all">Todos os Status</option>
              <option value="RASCUNHO">Rascunho</option>
              <option value="ENVIADO">Enviado</option>
              <option value="APROVADO">Aprovado</option>
              <option value="RECUSADO">Recusado</option>
              <option value="EXPIRADO">Expirado</option>
            </select>
          </div>

          <button
            onClick={() => loadQuotesData(true)}
            disabled={refreshing}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 transition cursor-pointer"
            title="Recarregar propostas"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-indigo-400' : ''}`} />
          </button>
        </div>

      </div>

      {/* 3. TABELA DE PROPOSTAS COMERCIAIS */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Nº Orçamento</th>
                <th className="py-3.5 px-4">Cliente Prospect</th>
                <th className="py-3.5 px-4">Configuração Técnica</th>
                <th className="py-3.5 px-4 text-right">Mensalidade</th>
                <th className="py-3.5 px-4 text-right">Setup</th>
                <th className="py-3.5 px-4 text-center">Validade</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/60 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-500 mb-2" />
                    Carregando propostas comerciais...
                  </td>
                </tr>
              ) : filteredQuotes.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Calculator className="w-8 h-8 mx-auto text-slate-600 mb-2" />
                    <p className="font-semibold text-slate-300">Nenhum orçamento encontrado</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {search || statusFilter !== 'all'
                        ? 'Tente ajustar os filtros de pesquisa.'
                        : 'Clique em "+ Novo Orçamento" para simular a primeira proposta.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredQuotes.map((q) => {
                  const statusConf = STATUS_CONFIG[q.status] || STATUS_CONFIG.RASCUNHO;
                  const isConverted = Boolean(q.converted_to_tenant_id);

                  return (
                    <tr
                      key={q.id}
                      className="hover:bg-slate-800/40 transition group"
                    >
                      {/* Número do Orçamento */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-white flex items-center gap-1.5">
                          <span>{q.quote_number}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {formatDate(q.created_at)}
                        </div>
                      </td>

                      {/* Cliente Prospect */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white text-xs">
                          {q.client_trade_name || q.client_name}
                        </div>
                        {q.client_trade_name && (
                          <div className="text-[11px] text-slate-400 truncate max-w-xs">
                            {q.client_name}
                          </div>
                        )}
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {q.client_document || q.client_email} {q.city ? `• ${q.city}/${q.state}` : ''}
                        </div>
                      </td>

                      {/* Configuração Técnica */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-950 text-indigo-300 border border-slate-800 text-[10px] font-mono">
                            {q.skus_count.toLocaleString('pt-BR')} SKUs
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-950 text-slate-300 border border-slate-800 text-[10px] font-mono">
                            {q.users_count} users
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-950 text-slate-300 border border-slate-800 text-[10px] font-mono">
                            {q.warehouses_count} galpão
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                          <Layers className="w-3 h-3 text-slate-500" />
                          <span>{q.selected_modules.length} módulos ativos</span>
                          <span className="text-slate-600">•</span>
                          <span className="uppercase font-mono text-[9px] text-indigo-400">{q.billing_cycle}</span>
                        </div>
                      </td>

                      {/* Mensalidade */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="font-mono font-bold text-emerald-400 text-sm">
                          R$ {q.monthly_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                        {q.discount_percent > 0 && (
                          <div className="text-[10px] text-slate-400 font-mono">
                            -{q.discount_percent}% desc.
                          </div>
                        )}
                      </td>

                      {/* Setup */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="font-mono font-bold text-slate-300 text-xs">
                          R$ {q.setup_fee.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          implantação
                        </div>
                      </td>

                      {/* Validade */}
                      <td className="py-3.5 px-4 text-center font-mono text-[11px] text-slate-400">
                        {formatDate(q.valid_until)}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex flex-col items-center gap-1">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${statusConf.bg} ${statusConf.text} ${statusConf.border}`}
                          >
                            {statusConf.label}
                          </span>
                          {isConverted && (
                            <span className="text-[9px] font-bold uppercase text-emerald-400 tracking-wider">
                              Tenant Ativo
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Ações */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          
                          {/* 1. Visualizar Proposta Timbrada */}
                          <button
                            onClick={() => setSelectedQuoteForDoc(q)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white transition cursor-pointer"
                            title="Visualizar Proposta Formal / Imprimir PDF"
                          >
                            <FileText className="w-4 h-4 text-indigo-400" />
                          </button>

                          {/* 2. Aprovar & Provisionar (se não convertido) */}
                          {!isConverted ? (
                            <button
                              onClick={() => setSelectedQuoteForProvision(q)}
                              className="p-1.5 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/80 transition cursor-pointer"
                              title="Aprovar e Provisionar Distribuidora Imediatamente"
                            >
                              <Building2 className="w-4 h-4 text-emerald-400" />
                            </button>
                          ) : (
                            <span
                              className="p-1.5 rounded-lg bg-emerald-950/40 text-emerald-500 cursor-default"
                              title="Já provisionado como Tenant ativo"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </span>
                          )}

                          {/* 3. Copiar Link Público */}
                          <button
                            onClick={() => handleCopyLink(q)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
                            title="Copiar Link da Proposta para Envio ao Cliente"
                          >
                            {copiedId === q.id ? (
                              <Check className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>

                          {/* 4. Dropdown Alterar Status */}
                          <div className="relative inline-block text-left">
                            <button
                              onClick={() => setOpenStatusDropdownId(openStatusDropdownId === q.id ? null : q.id)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
                              title="Alterar Status Comercial"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>

                            {openStatusDropdownId === q.id && (
                              <div className="absolute right-0 mt-1 w-36 bg-slate-900 border border-slate-800 rounded-xl shadow-xl z-20 py-1 text-[11px] font-semibold divide-y divide-slate-800">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(q.id, 'ENVIADO')}
                                  className="w-full text-left px-3 py-1.5 hover:bg-slate-800 text-blue-400 flex items-center justify-between"
                                >
                                  <span>Marcar Enviado</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(q.id, 'APROVADO')}
                                  className="w-full text-left px-3 py-1.5 hover:bg-slate-800 text-emerald-400 flex items-center justify-between"
                                >
                                  <span>Marcar Aprovado</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(q.id, 'RECUSADO')}
                                  className="w-full text-left px-3 py-1.5 hover:bg-slate-800 text-rose-400 flex items-center justify-between"
                                >
                                  <span>Marcar Recusado</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(q.id, 'RASCUNHO')}
                                  className="w-full text-left px-3 py-1.5 hover:bg-slate-800 text-slate-400 flex items-center justify-between"
                                >
                                  <span>Rascunho</span>
                                </button>
                              </div>
                            )}
                          </div>

                          {/* 5. Excluir */}
                          <button
                            onClick={() => handleDeleteQuote(q)}
                            className="p-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900 text-rose-400 hover:text-rose-200 transition cursor-pointer"
                            title="Excluir Orçamento"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                        </div>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: SIMULADOR DE PRECIFICAÇÃO DINÂMICA */}
      <PricingSimulatorModal
        isOpen={isSimulatorOpen}
        onClose={() => setIsSimulatorOpen(false)}
        onSuccess={async (newQuote, msg) => {
          showToast(msg);
          await loadQuotesData(true);
          if (onRefreshRequired) onRefreshRequired();
        }}
      />

      {/* MODAL 2: PROPOSTA COMERCIAL TIMBRADA (DOCUMENT VIEW) */}
      <QuoteLetterheadModal
        isOpen={Boolean(selectedQuoteForDoc)}
        quote={selectedQuoteForDoc}
        onClose={() => setSelectedQuoteForDoc(null)}
        onProvisionRequest={(q) => {
          setSelectedQuoteForProvision(q);
        }}
      />

      {/* MODAL 3: PROVISIONAR DISTRIBUIDORA A PARTIR DA PROPOSTA */}
      <QuoteProvisionModal
        isOpen={Boolean(selectedQuoteForProvision)}
        quote={selectedQuoteForProvision}
        onClose={() => setSelectedQuoteForProvision(null)}
        onSuccess={async (data, msg) => {
          showToast(msg);
          await loadQuotesData(true);
          if (onRefreshRequired) onRefreshRequired();
        }}
      />

    </div>
  );
}
