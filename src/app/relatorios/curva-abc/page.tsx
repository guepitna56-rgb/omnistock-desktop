'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  AlertTriangle, 
  ShoppingCart, 
  Search, 
  RefreshCw, 
  Boxes, 
  ArrowRight,
  Filter,
  CheckCircle2,
  Clock,
  Calculator
} from 'lucide-react';

export default function CurvaABCPage() {
  const [activeTab, setActiveTab] = useState<'abc' | 'reposicao'>('abc');
  const [abcData, setAbcData] = useState<any>(null);
  const [replenishmentList, setReplenishmentList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [classFilter, setClassFilter] = useState('TODAS');
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [resAbc, resRep] = await Promise.all([
        fetch('/api/relatorios/curva-abc'),
        fetch('/api/estoque/reposicao')
      ]);

      if (resAbc.ok) {
        const data = await resAbc.json();
        setAbcData(data);
      }

      if (resRep.ok) {
        const dataRep = await resRep.json();
        setReplenishmentList(dataRep.suggestions || []);
      }
    } catch {} finally {
      setLoading(false);
    }
  }

  // Filtragem local dos itens ABC
  const filteredAbcItems = (abcData?.itens || []).filter((item: any) => {
    const matchesClass = classFilter === 'TODAS' || item.classe_abc === classFilter;
    const matchesSearch = !search.trim() || 
      item.nome.toLowerCase().includes(search.toLowerCase()) || 
      item.sku.toLowerCase().includes(search.toLowerCase());
    return matchesClass && matchesSearch;
  });

  return (
    <AppLayout requiredModule="relatorios" requiredPermission="REPORTS_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#FF5F15] uppercase tracking-wider mb-1">
              <BarChart3 className="w-4 h-4" />
              <span>Inteligência de Compras & Gestão Financeira</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Curva ABC & Análise de Giro de Estoque
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Foco nos produtos que trazem 80% do seu faturamento, controle de capital imobilizado e prevenção de compras no "feeling".
            </p>
          </div>

          <button
            onClick={loadData}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition self-start sm:self-auto flex items-center gap-2 text-xs font-bold cursor-pointer shadow-xs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#FF5F15]' : ''}`} />
            <span>Atualizar Análise</span>
          </button>
        </div>

        {/* KPIs Principais de Capital e Faturamento */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs relative overflow-hidden">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Capital Total em Estoque</span>
            <div className="text-2xl font-extrabold text-slate-900 mt-2 font-mono">
              R$ {(abcData?.resumo?.capital_total_imobilizado || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Custo total dos itens armazenados</p>
          </div>

          <div className="p-5 rounded-xl bg-white border border-rose-200 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-rose-700 uppercase tracking-wider">Estoque Parado Crítico</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-2xl font-extrabold text-rose-800 mt-2 font-mono">
              R$ {(abcData?.resumo?.capital_parado_critico || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-rose-700 mt-1">&ge;60 dias sem nenhuma venda</p>
          </div>

          <div className="p-5 rounded-xl bg-white border border-emerald-200 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Faturamento Últimos 90d</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-2 font-mono">
              R$ {(abcData?.resumo?.faturamento_90d_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Base de cálculo da curva</p>
          </div>

          <div className="p-5 rounded-xl bg-white border border-blue-200 shadow-xs relative overflow-hidden">
            <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">Distribuição ABC</span>
            <div className="flex items-center gap-2 mt-2">
              <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                A: {abcData?.resumo?.classe_a_count || 0}
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
                B: {abcData?.resumo?.classe_b_count || 0}
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">
                C: {abcData?.resumo?.classe_c_count || 0}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Total: {abcData?.resumo?.total_produtos || 0} produtos</p>
          </div>
        </div>

        {/* Abas */}
        <div className="flex border-b border-slate-200 gap-2">
          <button
            onClick={() => setActiveTab('abc')}
            className={`py-3 px-5 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'abc'
                ? 'border-[#FF5F15] text-[#EA580C]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Matriz Curva ABC & Análise de Giro</span>
          </button>

          <button
            onClick={() => setActiveTab('reposicao')}
            className={`py-3 px-5 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'reposicao'
                ? 'border-[#FF5F15] text-[#EA580C]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Sugestões de Reposição Automática ({replenishmentList.length})</span>
          </button>
        </div>

        {/* ABA 1: CURVA ABC */}
        {activeTab === 'abc' && (
          <div className="space-y-4">
            {/* Filtros */}
            <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filtrar por nome ou SKU..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-xs placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F15]"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400" />
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:bg-white focus:border-[#FF5F15]"
                >
                  <option value="TODAS">Todas as Classes</option>
                  <option value="A">Classe A (Top 80% Faturamento)</option>
                  <option value="B">Classe B (15% Faturamento)</option>
                  <option value="C">Classe C (5% Faturamento)</option>
                </select>
              </div>
            </div>

            {/* Tabela ABC */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Classe</th>
                      <th className="px-5 py-3.5">Produto & SKU</th>
                      <th className="px-5 py-3.5 text-right">Faturamento 90d</th>
                      <th className="px-5 py-3.5 text-right">% Acumulado</th>
                      <th className="px-5 py-3.5 text-right">Estoque Físico</th>
                      <th className="px-5 py-3.5 text-right">Capital Preso</th>
                      <th className="px-5 py-3.5">Status de Giro</th>
                      <th className="px-5 py-3.5">Recomendação Operacional</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {loading ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-12 text-center text-slate-500">
                          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#FF5F15] mb-2" />
                          <span>Calculando Curva ABC...</span>
                        </td>
                      </tr>
                    ) : filteredAbcItems.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-12 text-center text-slate-500">
                          Nenhum produto atende aos filtros selecionados.
                        </td>
                      </tr>
                    ) : (
                      filteredAbcItems.map((item: any) => (
                        <tr key={item.product_id} className="hover:bg-slate-50/70 transition">
                          <td className="px-5 py-4">
                            <span className={`w-8 h-8 rounded-lg font-extrabold text-sm flex items-center justify-center ${
                              item.classe_abc === 'A'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : item.classe_abc === 'B'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {item.classe_abc}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="font-bold text-slate-900">{item.nome}</div>
                            <div className="text-[11px] text-slate-500 font-mono">SKU: {item.sku}</div>
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-bold text-slate-900">
                            R$ {item.faturamento_90d.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            <span className="text-[10px] text-slate-500 block font-normal">
                              {item.unidades_vendidas_90d} un vendidas
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-semibold text-slate-600">
                            {item.percentual_acumulado}%
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-bold text-slate-900">
                            {item.estoque_atual} {item.unidade}
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-bold text-amber-800">
                            R$ {item.valor_estoque_custo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-5 py-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              item.status_giro === 'ALTO_GIRO'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : item.status_giro === 'MEDIO_GIRO'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : item.status_giro === 'PARADO_CRITICO'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}>
                              {item.status_giro === 'PARADO_CRITICO' ? (
                                <span className="inline-flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3 text-rose-600" /> PARADO CRÍTICO
                                </span>
                              ) : item.status_giro}
                            </span>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {item.dias_sem_venda === 999 ? 'Sem vendas 90d' : `${item.dias_sem_venda}d sem venda`}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <span className="text-slate-600 text-[11px]">
                              {item.sugestao_acao}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ABA 2: SUGESTÕES DE REPOSIÇÃO */}
        {activeTab === 'reposicao' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-between shadow-xs">
              <div>
                <h3 className="text-sm font-bold text-orange-950 flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-[#FF5F15]" />
                  <span>Cálculo Automático de Ponto de Pedido</span>
                </h3>
                <p className="text-xs text-orange-800 mt-0.5">
                  Fórmula: Consumo Médio Diário &times; Lead Time (7 dias) + Estoque de Segurança.
                </p>
              </div>

              <Link
                href="/compras/novo"
                className="px-4 py-2 bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
              >
                + Criar Pedido de Compra
              </Link>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Urgência</th>
                      <th className="px-5 py-3.5">Produto & SKU</th>
                      <th className="px-5 py-3.5 text-right">Saldo Atual</th>
                      <th className="px-5 py-3.5 text-right">Estoque Mínimo</th>
                      <th className="px-5 py-3.5 text-right">Consumo Diário</th>
                      <th className="px-5 py-3.5 text-right">Qtd Sugerida</th>
                      <th className="px-5 py-3.5 text-right">Investimento (R$)</th>
                      <th className="px-5 py-3.5">Fornecedor Padrão</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {loading ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-12 text-center text-slate-500">
                          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#FF5F15] mb-2" />
                          <span>Calculando reposições necessárias...</span>
                        </td>
                      </tr>
                    ) : replenishmentList.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-12 text-center text-emerald-700">
                          <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-600" />
                          <span className="font-semibold">Excelente! Todos os produtos estão com níveis saudáveis de estoque.</span>
                        </td>
                      </tr>
                    ) : (
                      replenishmentList.map((item) => (
                        <tr key={item.product_id} className="hover:bg-slate-50/70 transition">
                          <td className="px-5 py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              item.status_urgencia === 'URGENTE'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : item.status_urgencia === 'ALERTA'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}>
                              {item.status_urgencia === 'URGENTE' ? (
                                <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> ZERADO</span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> ABAIXO DO MÍNIMO</span>
                              )}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="font-bold text-slate-900">{item.nome}</div>
                            <div className="text-[11px] text-slate-500 font-mono">SKU: {item.sku}</div>
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-bold text-slate-900">
                            {item.estoque_atual} {item.unidade}
                          </td>
                          <td className="px-5 py-4 text-right font-mono text-slate-500">
                            {item.estoque_minimo} {item.unidade}
                          </td>
                          <td className="px-5 py-4 text-right font-mono text-slate-600">
                            {item.consumo_medio_diario}/dia
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-extrabold text-emerald-700 text-sm">
                            +{item.quantidade_sugerida} {item.unidade}
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-bold text-slate-900">
                            R$ {item.investimento_estimado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {item.fornecedor_padrao_nome || 'Não vinculado'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
