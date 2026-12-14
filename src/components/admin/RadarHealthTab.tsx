'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, 
  CheckCircle2, 
  AlertTriangle, 
  AlertOctagon, 
  ShieldCheck, 
  ShieldAlert, 
  Calculator, 
  MessageSquare, 
  Phone, 
  Mail, 
  Copy, 
  Check, 
  ExternalLink, 
  RefreshCw, 
  Search, 
  Filter, 
  ArrowUpRight, 
  Crown, 
  Boxes, 
  Users, 
  Warehouse, 
  Clock, 
  Calendar, 
  Activity, 
  X,
  ChevronRight,
  Info
} from 'lucide-react';
import { TenantUpsellAlert, TenantHealthScore, HealthStatus } from '@/lib/db/types';

interface UpsellMetrics {
  total_tenants: number;
  alerts_count: number;
  potential_expansion_mrr: number;
  skus_alerts_count: number;
  users_alerts_count: number;
  warehouses_alerts_count: number;
}

interface HealthMetrics {
  total_tenants: number;
  healthy_count: number;
  warning_count: number;
  at_risk_count: number;
  average_score: number;
}

interface RadarHealthTabProps {
  onOpenQuoteSimulator?: (tenantData: {
    tenant_id: string;
    client_name: string;
    client_trade_name: string;
    skus_count: number;
    users_count: number;
    warehouses_count: number;
    recommended_plan?: string;
  }) => void;
  tenantsData?: any[];
}

export default function RadarHealthTab({ onOpenQuoteSimulator, tenantsData }: RadarHealthTabProps) {
  // Dados de Upsell
  const [upsellAlerts, setUpsellAlerts] = useState<TenantUpsellAlert[]>([]);
  const [upsellMetrics, setUpsellMetrics] = useState<UpsellMetrics | null>(null);
  
  // Dados de Health Score
  const [healthScores, setHealthScores] = useState<TenantHealthScore[]>([]);
  const [healthMetrics, setHealthMetrics] = useState<HealthMetrics | null>(null);
  
  // Lista de tenants com contatos para modal
  const [tenantsList, setTenantsList] = useState<any[]>(tenantsData || []);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filtros de Upsell
  const [upsellFilterOnlyAlerts, setUpsellFilterOnlyAlerts] = useState(true);
  const [upsellSearch, setUpsellSearch] = useState('');

  // Filtros de Health Score
  const [healthStatusFilter, setHealthStatusFilter] = useState<'ALL' | HealthStatus>('ALL');
  const [healthSearch, setHealthSearch] = useState('');

  // Modal de Contato Suporte / Sucesso
  const [contactModalTenant, setContactModalTenant] = useState<TenantHealthScore | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const fetchData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMsg(null);

    try {
      const [upsellRes, healthRes] = await Promise.all([
        fetch('/api/saas/upsell'),
        fetch('/api/saas/health'),
      ]);

      if (!upsellRes.ok || !healthRes.ok) {
        throw new Error('Falha ao obter métricas de radar e saúde da plataforma');
      }

      const upsellData = await upsellRes.json();
      const healthData = await healthRes.json();

      if (upsellData.success) {
        setUpsellAlerts(upsellData.alerts || []);
        setUpsellMetrics(upsellData.metrics || null);
      }

      if (healthData.success) {
        setHealthScores(healthData.scores || []);
        setHealthMetrics(healthData.metrics || null);
      }

      // Se não temos tenantsData via prop, carrega para termos telefones e dados de contato
      if (!tenantsData || tenantsData.length === 0) {
        try {
          const tenantsRes = await fetch('/api/saas/tenants');
          if (tenantsRes.ok) {
            const tData = await tenantsRes.json();
            if (tData.success && tData.tenants) {
              setTenantsList(tData.tenants);
            }
          }
        } catch {
          // ignora falha secundária de contatos
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao sincronizar dados');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (tenantsData && tenantsData.length > 0) {
      setTenantsList(tenantsData);
    }
  }, [tenantsData]);

  // Alertas de Upsell filtrados
  const filteredUpsellAlerts = useMemo(() => {
    return upsellAlerts.filter((item) => {
      if (upsellFilterOnlyAlerts) {
        const hasAlert = item.is_skus_alert || item.is_users_alert || item.is_warehouses_alert;
        if (!hasAlert) return false;
      }

      if (upsellSearch.trim()) {
        const q = upsellSearch.toLowerCase();
        const matchesName = item.tenant_name?.toLowerCase().includes(q) || item.trade_name?.toLowerCase().includes(q);
        const matchesPlan = item.plan_id?.toLowerCase().includes(q);
        if (!matchesName && !matchesPlan) return false;
      }

      return true;
    });
  }, [upsellAlerts, upsellFilterOnlyAlerts, upsellSearch]);

  // Health Scores filtrados
  const filteredHealthScores = useMemo(() => {
    return healthScores.filter((item) => {
      if (healthStatusFilter !== 'ALL' && item.status !== healthStatusFilter) {
        return false;
      }

      if (healthSearch.trim()) {
        const q = healthSearch.toLowerCase();
        const matchesName = item.tenant_name?.toLowerCase().includes(q) || item.trade_name?.toLowerCase().includes(q);
        const matchesPlan = item.plan_id?.toLowerCase().includes(q);
        if (!matchesName && !matchesPlan) return false;
      }

      return true;
    });
  }, [healthScores, healthStatusFilter, healthSearch]);

  const copyToClipboard = (text: string, fieldName: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Helper para obter detalhes extras do tenant para o modal
  const getTenantContactDetails = (tenantId: string) => {
    const found = tenantsList.find((t: any) => t.id === tenantId);
    return {
      telefone: found?.telefone || '',
      email: found?.email || found?.admin_user?.email || '',
      adminNome: found?.admin_user?.nome || 'Decisor / Administrador',
      cidade: found?.cidade || '',
      estado: found?.estado || '',
    };
  };

  // Monta link do WhatsApp com mensagem amigável pré-formatada
  const generateWhatsAppUrl = (phoneRaw: string, tradeName: string, contactName: string) => {
    const digits = phoneRaw.replace(/\D/g, '');
    const phoneWithCountry = digits.startsWith('55') ? digits : `55${digits}`;
    const message = `Olá, ${contactName}! Sou do suporte OmniStock e gostaria de saber se vocês da ${tradeName} precisam de algum auxílio ou treinamento na operação do sistema.`;
    return `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(message)}`;
  };

  const getScoreColorBadge = (score: number, status: HealthStatus) => {
    if (status === 'HEALTHY' || score >= 70) {
      return {
        bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
        bar: 'bg-emerald-500',
        label: 'Saudável',
      };
    }
    if (status === 'WARNING' || score >= 40) {
      return {
        bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
        bar: 'bg-amber-500',
        label: 'Em Atenção',
      };
    }
    return {
      bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
      bar: 'bg-rose-500',
      label: 'Risco de Churn',
    };
  };

  const getProgressColor = (percent: number) => {
    if (percent >= 90) return 'bg-rose-500';
    if (percent >= 80) return 'bg-amber-500';
    if (percent >= 50) return 'bg-blue-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="space-y-8">
      {/* Barra de título e botão de sincronização */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-400" />
            Radar de Upsell & Matriz de Health Score
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Monitoramento preditivo de capacidade, expansão de faturamento (MRR) e mitigação antecipada de churn.
          </p>
        </div>

        <button
          onClick={() => fetchData(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-indigo-400' : ''}`} />
          <span>{refreshing ? 'Atualizando...' : 'Atualizar Radar'}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-sm flex items-center gap-3">
          <AlertOctagon className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 5 Cards no Topo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Oportunidades de Upsell */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Oportunidades Upsell</span>
            <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-white">{upsellMetrics?.alerts_count ?? 0}</span>
              <span className="text-xs font-bold text-amber-400">alertas ativos</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {upsellMetrics ? `${upsellMetrics.skus_alerts_count} SKUs | ${upsellMetrics.users_alerts_count} Usuários` : 'Calculando...'}
            </p>
          </div>
        </div>

        {/* Card 2: MRR Adicional Estimado */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Expansão de MRR</span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs text-slate-400">R$</span>
              <span className="text-2xl font-black text-emerald-400">
                {(upsellMetrics?.potential_expansion_mrr ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Potencial em propostas de upgrade</p>
          </div>
        </div>

        {/* Card 3: Distribuidoras Saudáveis */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Saudáveis</span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-emerald-400">{healthMetrics?.healthy_count ?? 0}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Score &ge; 70
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Engajamento pleno e vendas ativas</p>
          </div>
        </div>

        {/* Card 4: Em Atenção */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Em Atenção</span>
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-amber-400">{healthMetrics?.warning_count ?? 0}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Score 40-69
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Queda de ritmo ou logins espaçados</p>
          </div>
        </div>

        {/* Card 5: Risco Crítico de Churn */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Risco Crítico</span>
            <span className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <ShieldAlert className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-rose-400">{healthMetrics?.at_risk_count ?? 0}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                Score &lt; 40
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Requer ação proativa imediata</p>
          </div>
        </div>
      </div>

      {/* SEÇÃO 1: RADAR DE UPSELL & LIMITES DE SKUs */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-400" />
              Radar de Upsell & Capacidade Contratada
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Distribuidoras operando próximas ao teto de SKUs, usuários ou depósitos (&ge; 80% do limite).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar distribuidora..."
                value={upsellSearch}
                onChange={(e) => setUpsellSearch(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 w-48 sm:w-56"
              />
            </div>

            <button
              onClick={() => setUpsellFilterOnlyAlerts(!upsellFilterOnlyAlerts)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                upsellFilterOnlyAlerts
                  ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{upsellFilterOnlyAlerts ? 'Apenas com Alertas (>= 80%)' : 'Exibir Todas'}</span>
            </button>
          </div>
        </div>

        {/* Tabela de Upsell */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold bg-slate-950/40">
                <th className="px-4 py-3">Distribuidora</th>
                <th className="px-4 py-3">Catálogo de SKUs</th>
                <th className="px-4 py-3">Usuários Ativos</th>
                <th className="px-4 py-3">Depósitos</th>
                <th className="px-4 py-3">Recomendação & MRR</th>
                <th className="px-4 py-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-400" />
                    Carregando matriz de capacidade...
                  </td>
                </tr>
              ) : filteredUpsellAlerts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    {upsellFilterOnlyAlerts
                      ? 'Nenhuma distribuidora está acima de 80% do limite no momento. Todas operam com folga!'
                      : 'Nenhum resultado encontrado para a busca.'}
                  </td>
                </tr>
              ) : (
                filteredUpsellAlerts.map((alert) => {
                  const hasAlert = alert.is_skus_alert || alert.is_users_alert || alert.is_warehouses_alert;
                  return (
                    <tr key={alert.tenant_id} className="hover:bg-slate-800/30 transition">
                      {/* Nome & Plano */}
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-200">{alert.trade_name}</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[200px]">{alert.tenant_name}</div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-slate-800 text-slate-300 border border-slate-700">
                            {alert.plan_id}
                          </span>
                          {hasAlert && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-0.5">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              Limite
                            </span>
                          )}
                        </div>
                      </td>

                      {/* SKUs */}
                      <td className="px-4 py-3.5 min-w-[150px]">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="text-slate-400">
                            {alert.skus_current.toLocaleString('pt-BR')} / {alert.skus_limit === 0 ? '∞' : alert.skus_limit.toLocaleString('pt-BR')}
                          </span>
                          <span className={`font-mono font-bold ${alert.is_skus_alert ? 'text-rose-400' : 'text-slate-300'}`}>
                            {alert.skus_usage_percent}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${getProgressColor(alert.skus_usage_percent)}`}
                            style={{ width: `${Math.min(100, alert.skus_usage_percent)}%` }}
                          />
                        </div>
                      </td>

                      {/* Usuários */}
                      <td className="px-4 py-3.5 min-w-[130px]">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="text-slate-400">
                            {alert.users_current} / {alert.users_limit === 0 ? '∞' : alert.users_limit}
                          </span>
                          <span className={`font-mono font-bold ${alert.is_users_alert ? 'text-amber-400' : 'text-slate-300'}`}>
                            {alert.users_usage_percent}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${getProgressColor(alert.users_usage_percent)}`}
                            style={{ width: `${Math.min(100, alert.users_usage_percent)}%` }}
                          />
                        </div>
                      </td>

                      {/* Depósitos */}
                      <td className="px-4 py-3.5 min-w-[130px]">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="text-slate-400">
                            {alert.warehouses_current} / {alert.warehouses_limit === 0 ? '∞' : alert.warehouses_limit}
                          </span>
                          <span className={`font-mono font-bold ${alert.is_warehouses_alert ? 'text-amber-400' : 'text-slate-300'}`}>
                            {alert.warehouses_usage_percent}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${getProgressColor(alert.warehouses_usage_percent)}`}
                            style={{ width: `${Math.min(100, alert.warehouses_usage_percent)}%` }}
                          />
                        </div>
                      </td>

                      {/* Sugestão de Upgrade & MRR */}
                      <td className="px-4 py-3.5">
                        {alert.recommended_plan ? (
                          <div>
                            <div className="font-semibold text-indigo-300 flex items-center gap-1">
                              <Crown className="w-3 h-3 text-indigo-400" />
                              Plano {alert.recommended_plan}
                            </div>
                            <div className="text-[11px] text-emerald-400 font-mono font-bold mt-0.5">
                              + R$ {(alert.estimated_additional_mrr || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}/mês
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-500 italic text-[11px]">Consumo normal</span>
                        )}
                      </td>

                      {/* Ação: Criar Proposta de Upgrade */}
                      <td className="px-4 py-3.5 text-right">
                        <button
                          onClick={() => {
                            if (onOpenQuoteSimulator) {
                              onOpenQuoteSimulator({
                                tenant_id: alert.tenant_id,
                                client_name: alert.tenant_name,
                                client_trade_name: alert.trade_name,
                                skus_count: Math.max(alert.skus_current, alert.skus_limit),
                                users_count: Math.max(alert.users_current, alert.users_limit),
                                warehouses_count: Math.max(alert.warehouses_current, alert.warehouses_limit),
                                recommended_plan: alert.recommended_plan,
                              });
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-xs shadow-indigo-600/30 transition cursor-pointer"
                        >
                          <Calculator className="w-3.5 h-3.5" />
                          <span>Criar Proposta de Upgrade</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SEÇÃO 2: MATRIZ DE HEALTH SCORE & PREVENÇÃO DE CHURN */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-indigo-400" />
              Matriz de Health Score & Prevenção de Churn
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Indicador algorítmico baseado em frequência de acessos, emissão contínua de pedidos de vendas e movimentações.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar cliente..."
                value={healthSearch}
                onChange={(e) => setHealthSearch(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 w-48 sm:w-56"
              />
            </div>

            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setHealthStatusFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  healthStatusFilter === 'ALL'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Todos
              </button>
              <button
                onClick={() => setHealthStatusFilter('HEALTHY')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  healthStatusFilter === 'HEALTHY'
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    : 'text-slate-400 hover:text-emerald-400'
                }`}
              >
                Saudáveis
              </button>
              <button
                onClick={() => setHealthStatusFilter('WARNING')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  healthStatusFilter === 'WARNING'
                    ? 'bg-amber-950 text-amber-300 border border-amber-800'
                    : 'text-slate-400 hover:text-amber-400'
                }`}
              >
                Em Atenção
              </button>
              <button
                onClick={() => setHealthStatusFilter('AT_RISK')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  healthStatusFilter === 'AT_RISK'
                    ? 'bg-rose-950 text-rose-300 border border-rose-800'
                    : 'text-slate-400 hover:text-rose-400'
                }`}
              >
                Risco Crítico
              </button>
            </div>
          </div>
        </div>

        {/* Tabela de Health Score */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold bg-slate-950/40">
                <th className="px-4 py-3">Distribuidora</th>
                <th className="px-4 py-3">Health Score</th>
                <th className="px-4 py-3">Último Login</th>
                <th className="px-4 py-3">Vendas & Pedidos (30d)</th>
                <th className="px-4 py-3">Diagnóstico de Riscos</th>
                <th className="px-4 py-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-400" />
                    Carregando matriz de saúde dos clientes...
                  </td>
                </tr>
              ) : filteredHealthScores.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Nenhuma distribuidora encontrada com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filteredHealthScores.map((scoreItem) => {
                  const badge = getScoreColorBadge(scoreItem.score, scoreItem.status);
                  return (
                    <tr key={scoreItem.tenant_id} className="hover:bg-slate-800/30 transition">
                      {/* Distribuidora */}
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-200">{scoreItem.trade_name}</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[200px]">{scoreItem.tenant_name}</div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-slate-800 text-slate-300 border border-slate-700">
                            {scoreItem.plan_id}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            scoreItem.subscription_status === 'ATIVO' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                            scoreItem.subscription_status === 'TRIAL' ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20' :
                            'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}>
                            {scoreItem.subscription_status}
                          </span>
                        </div>
                      </td>

                      {/* Health Score */}
                      <td className="px-4 py-3.5 min-w-[140px]">
                        <div className="flex items-center gap-2.5">
                          <div className="relative flex items-center justify-center">
                            <span className={`text-base font-black font-mono px-2 py-1 rounded-xl border ${badge.bg}`}>
                              {scoreItem.score}
                            </span>
                          </div>
                          <div>
                            <span className="text-[11px] font-bold block text-slate-200">
                              {badge.label}
                            </span>
                            <div className="w-16 bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800 mt-1">
                              <div
                                className={`h-full rounded-full ${badge.bar}`}
                                style={{ width: `${scoreItem.score}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Último Login */}
                      <td className="px-4 py-3.5 text-[11px]">
                        <div className="flex items-center gap-1.5 text-slate-300 font-medium">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          <span>
                            {scoreItem.days_inactive_login === 0
                              ? 'Acessou hoje'
                              : scoreItem.days_inactive_login === 1
                              ? 'Ontem'
                              : `Há ${scoreItem.days_inactive_login} dias`}
                          </span>
                        </div>
                        {scoreItem.last_login_at ? (
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            {new Date(scoreItem.last_login_at).toLocaleDateString('pt-BR')} às{' '}
                            {new Date(scoreItem.last_login_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        ) : (
                          <div className="text-[10px] text-amber-400 mt-0.5">Nunca logou</div>
                        )}
                      </td>

                      {/* Pedidos de Venda */}
                      <td className="px-4 py-3.5 text-[11px]">
                        <div className="font-semibold text-slate-200">
                          {scoreItem.orders_count_30d}{' '}
                          <span className="text-slate-400 font-normal">pedidos em 30d</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {scoreItem.last_order_at
                            ? `Último há ${scoreItem.days_inactive_orders} dia(s)`
                            : 'Sem pedidos emitidos'}
                        </div>
                      </td>

                      {/* Fatores de Risco */}
                      <td className="px-4 py-3.5 max-w-[260px]">
                        {scoreItem.risk_factors.length === 0 ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                            <CheckCircle2 className="w-3 h-3" />
                            Nenhum risco detectado
                          </span>
                        ) : (
                          <div className="space-y-1">
                            {scoreItem.risk_factors.slice(0, 2).map((risk, idx) => (
                              <div
                                key={idx}
                                className="text-[10px] text-amber-300 bg-amber-950/40 border border-amber-800/40 rounded px-1.5 py-0.5 flex items-center gap-1"
                              >
                                <span className="w-1 h-1 rounded-full bg-amber-400 shrink-0" />
                                <span className="truncate">{risk}</span>
                              </div>
                            ))}
                            {scoreItem.risk_factors.length > 2 && (
                              <span className="text-[9px] text-slate-500 block">
                                +{scoreItem.risk_factors.length - 2} outros fatores
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Ação: Contato de Sucesso / Suporte */}
                      <td className="px-4 py-3.5 text-right">
                        <button
                          onClick={() => setContactModalTenant(scoreItem)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Contato de Sucesso</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: CONTATO DE SUCESSO / SUPORTE & WHATSAPP */}
      {contactModalTenant && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            {/* Header Modal */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Contato Proativo de Sucesso</h3>
                  <p className="text-[11px] text-slate-400">Prevenção de churn & apoio operacional</p>
                </div>
              </div>
              <button
                onClick={() => setContactModalTenant(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Conteúdo Modal */}
            <div className="p-6 space-y-5">
              {/* Card da Empresa & Score */}
              {(() => {
                const details = getTenantContactDetails(contactModalTenant.tenant_id);
                const badge = getScoreColorBadge(contactModalTenant.score, contactModalTenant.status);
                const whatsappUrl = details.telefone
                  ? generateWhatsAppUrl(details.telefone, contactModalTenant.trade_name, details.adminNome)
                  : null;

                return (
                  <>
                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-white">{contactModalTenant.trade_name}</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[280px]">
                          {contactModalTenant.tenant_name}
                        </div>
                        {details.cidade && (
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            {details.cidade}/{details.estado}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <span className={`text-xs font-black font-mono px-2 py-0.5 rounded-lg border ${badge.bg}`}>
                          Score {contactModalTenant.score}/100
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-1">
                          {contactModalTenant.subscription_status}
                        </span>
                      </div>
                    </div>

                    {/* Fatores de Risco Atuais */}
                    {contactModalTenant.risk_factors.length > 0 && (
                      <div className="bg-amber-950/20 border border-amber-800/40 rounded-xl p-3">
                        <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5 mb-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Motivos do Contato (Fatores Detectados):
                        </span>
                        <ul className="space-y-1">
                          {contactModalTenant.risk_factors.map((f, i) => (
                            <li key={i} className="text-[11px] text-amber-200/80 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Dados do Decisor */}
                    <div className="space-y-2.5">
                      <label className="text-xs font-bold text-slate-300">Decisor / Administrador Principal</label>
                      
                      {/* Telefone */}
                      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-emerald-400" />
                          <div>
                            <span className="text-slate-400 block text-[10px]">Telefone / WhatsApp</span>
                            <span className="text-slate-200 font-semibold font-mono">
                              {details.telefone || 'Telefone não registrado'}
                            </span>
                          </div>
                        </div>
                        {details.telefone && (
                          <button
                            onClick={() => copyToClipboard(details.telefone, 'tel')}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                            title="Copiar telefone"
                          >
                            {copiedField === 'tel' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>

                      {/* E-mail */}
                      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4 text-blue-400" />
                          <div>
                            <span className="text-slate-400 block text-[10px]">E-mail Corporativo</span>
                            <span className="text-slate-200 font-semibold">
                              {details.email || 'E-mail não cadastrado'}
                            </span>
                          </div>
                        </div>
                        {details.email && (
                          <button
                            onClick={() => copyToClipboard(details.email, 'email')}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                            title="Copiar e-mail"
                          >
                            {copiedField === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Mensagem Pré-Formatada */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-300">Mensagem Amigável Pré-Formatada</label>
                        <button
                          onClick={() => {
                            const msg = `Olá, ${details.adminNome}! Sou do suporte OmniStock e gostaria de saber se vocês da ${contactModalTenant.trade_name} precisam de algum auxílio na operação do sistema.`;
                            copyToClipboard(msg, 'msg');
                          }}
                          className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                        >
                          {copiedField === 'msg' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedField === 'msg' ? 'Copiado!' : 'Copiar texto'}</span>
                        </button>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 italic">
                        &ldquo;Olá, {details.adminNome}! Sou do suporte OmniStock e gostaria de saber se vocês da {contactModalTenant.trade_name} precisam de algum auxílio na operação do sistema...&rdquo;
                      </div>
                    </div>

                    {/* Botões de Ação */}
                    <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                      {whatsappUrl ? (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/30 transition cursor-pointer"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>Abrir WhatsApp com Mensagem</span>
                          <ExternalLink className="w-3.5 h-3.5 ml-1" />
                        </a>
                      ) : (
                        <div className="w-full text-center text-xs text-slate-500 py-2">
                          Telefone não disponível para abertura direta de WhatsApp
                        </div>
                      )}

                      {details.email && (
                        <a
                          href={`mailto:${details.email}?subject=${encodeURIComponent(`Apoio OmniStock - ${contactModalTenant.trade_name}`)}`}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition cursor-pointer"
                        >
                          <Mail className="w-4 h-4 text-blue-400" />
                          <span>Enviar E-mail</span>
                        </a>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
