'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  Boxes, 
  Warehouse, 
  AlertTriangle, 
  XCircle, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  ArrowLeftRight, 
  ClipboardCheck, 
  History, 
  Loader2, 
  AlertCircle,
  ArrowRight,
  TrendingUp,
  Package,
  ShoppingBag,
  Users,
  DollarSign,
  ListChecks,
  CheckCircle2,
  Truck,
  ShoppingCart,
  PackageCheck,
  Wallet,
  ShieldAlert,
  Layers,
  ShieldCheck
} from 'lucide-react';

interface DashboardData {
  organizationName: string;
  organizationStatus: string;
  productsCount: number;
  categoriesCount: number;
  usersCount: number;
  warehousesCount: number;
  totalUnidadesEstoque: number;
  produtosSemEstoque: number;
  produtosAbaixoMinimo: number;
  movimentacoesHoje: number;
  entradasHoje: number;
  saidasHoje: number;
  transferenciasEmAndamento: number;
  inventariosEmAndamento: number;
  pedidosHoje?: number;
  aguardandoSeparacao?: number;
  clientesCount?: number;
  valorTotalVendasMes?: number;
  ultimasMovimentacoes?: {
    id: string;
    produto_nome: string;
    produto_sku: string;
    tipo: string;
    quantidade: number;
    created_at: string;
  }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await fetch('/api/dashboard', {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' }
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          if (errData.redirect_url) {
            window.location.href = errData.redirect_url;
            return;
          }
          setError(errData.error || 'Não foi possível carregar as métricas do painel.');
          return;
        }
        const json = await res.json();
        setData(json);
      } catch {
        setError('Erro de conexão ao carregar o dashboard.');
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  return (
    <AppLayout requiredPermission="DASHBOARD_VIEW">
      <div className="space-y-6 pb-12">
        {/* Cabeçalho do Dashboard */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Painel Operacional da Distribuidora</h1>
            <p className="text-xs text-slate-500 mt-1">
              Indicadores em tempo real de saldo físico, pedidos comerciais, fluxo WMS e alertas de suprimento.
            </p>
          </div>

          {data && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Distribuidora:</span>
              <strong className="text-xs text-slate-800">{data.organizationName || 'Empresa Ativa'}</strong>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {data.organizationStatus}
              </span>
            </div>
          )}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center p-16 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-[#FF5F15] mb-2" />
            <p className="text-sm">Carregando métricas operacionais reais...</p>
          </div>
        ) : data && (
          <>
            {/* Bloco 1: KPIs Principais (Estoque, Rupturas e Comercial) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link 
                href="/estoque" 
                className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 hover:border-blue-400 shadow-xs transition group block"
                title="Consultar Saldo e Produtos em Estoque"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider group-hover:text-blue-700 transition">Volume em Estoque</span>
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition">
                    <Boxes className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                  {data.totalUnidadesEstoque.toLocaleString('pt-BR')}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-slate-500">unidades físicas em armazém</p>
                  <span className="text-xs font-semibold text-blue-600 group-hover:underline">Ver saldos →</span>
                </div>
              </Link>

              <div className="bg-white p-4 sm:p-5 rounded-xl border border-amber-200 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Abaixo do Mínimo</span>
                  <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-amber-900 mt-2">
                  {data.produtosAbaixoMinimo}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-amber-700">ponto de reposição</p>
                  <Link href="/alertas" className="text-xs font-semibold text-amber-800 hover:underline">
                    Ver alertas →
                  </Link>
                </div>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-xl border border-rose-200 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-700 uppercase tracking-wider">Sem Estoque (Ruptura)</span>
                  <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                    <XCircle className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-rose-900 mt-2">
                  {data.produtosSemEstoque}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-rose-700">saldo zerado</p>
                  <Link href="/alertas" className="text-xs font-semibold text-rose-800 hover:underline">
                    Ver rupturas →
                  </Link>
                </div>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-xl border border-emerald-200 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Pedidos Hoje</span>
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-emerald-900 mt-2">
                  {data.pedidosHoje ?? 0}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-emerald-700">
                    {data.aguardandoSeparacao ? `${data.aguardandoSeparacao} no picking WMS` : 'sem fila de espera'}
                  </p>
                  <Link href="/vendas" className="text-xs font-semibold text-emerald-800 hover:underline">
                    Ver pedidos →
                  </Link>
                </div>
              </div>
            </div>

            {/* Bloco 2: Operação do Dia & Atividades em Andamento */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link 
                href="/estoque/historico?tipo=ENTRADA" 
                className="bg-white p-4 rounded-xl border border-slate-200 hover:border-emerald-300 shadow-xs transition group block"
                title="Ver Histórico de Entradas de Hoje"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 group-hover:text-emerald-700 transition">Entradas Hoje</span>
                  <ArrowDownCircle className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
                </div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{data.entradasHoje}</div>
                <p className="text-[11px] text-slate-400 mt-0.5 group-hover:text-emerald-700 transition">movimentações de entrada →</p>
              </Link>

              <Link 
                href="/estoque/historico?tipo=SAIDA" 
                className="bg-white p-4 rounded-xl border border-slate-200 hover:border-rose-300 shadow-xs transition group block"
                title="Ver Histórico de Saídas de Hoje"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 group-hover:text-rose-700 transition">Saídas Hoje</span>
                  <ArrowUpCircle className="w-4 h-4 text-rose-600 group-hover:scale-110 transition-transform" />
                </div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{data.saidasHoje}</div>
                <p className="text-[11px] text-slate-400 mt-0.5 group-hover:text-rose-700 transition">movimentações de saída →</p>
              </Link>

              <Link 
                href="/estoque/transferencias" 
                className="bg-white p-4 rounded-xl border border-slate-200 hover:border-blue-300 shadow-xs transition group block"
                title="Ver Transferências em Andamento"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 group-hover:text-blue-700 transition">Transferências Ativas</span>
                  <ArrowLeftRight className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
                </div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{data.transferenciasEmAndamento}</div>
                <p className="text-[11px] text-slate-400 mt-0.5 group-hover:text-blue-700 transition">cargas em trânsito →</p>
              </Link>

              <Link 
                href="/inventario" 
                className="bg-white p-4 rounded-xl border border-slate-200 hover:border-purple-300 shadow-xs transition group block"
                title="Ver Sessões de Inventário Físico"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 group-hover:text-purple-700 transition">Inventários Ativos</span>
                  <ClipboardCheck className="w-4 h-4 text-purple-600 group-hover:scale-110 transition-transform" />
                </div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{data.inventariosEmAndamento}</div>
                <p className="text-[11px] text-slate-400 mt-0.5 group-hover:text-purple-700 transition">sessões em contagem/análise →</p>
              </Link>
            </div>

            {/* Banner Executivo: Criação de Contas & Acessos às Dashboards */}
            <div className="rounded-2xl border border-slate-800 bg-[#0B1B2D] p-5 sm:p-6 text-white shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-40 bg-gradient-to-l from-[#FF5F15]/15 via-transparent to-transparent pointer-events-none" />
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-orange-500/20 text-[#FF7A38] border border-orange-500/30">
                      Administração de Acessos
                    </span>
                    <span className="text-xs text-slate-400">
                      {data.usersCount} colaboradores cadastrados
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                    Crie as contas da sua equipe para liberar as Dashboards Especializadas
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Cada colaborador acessa seu próprio painel com permissões exclusivas: <strong>Financeiro</strong>, <strong>Vendas & Comercial</strong>, <strong>Operação de Estoque/WMS</strong>, <strong>Expedição & Frotas</strong> ou <strong>Suprimentos</strong>.
                  </p>
                </div>

                <div className="shrink-0 flex items-center gap-3">
                  <Link
                    href="/usuarios"
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold text-xs shadow-lg shadow-orange-500/20 transition active:scale-[0.98] flex items-center gap-2 cursor-pointer"
                  >
                    <Users className="w-4 h-4" />
                    <span>Gerenciar Acessos & Criar Usuários</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Bloco 3: Hub de Funcionalidades Operacionais da Distribuidora */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-[#FF5F15]" />
                  <div>
                    <h2 className="font-bold text-slate-900 text-sm">Módulos & Funcionalidades Operacionais</h2>
                    <p className="text-[11px] text-slate-400">Acesso rápido aos fluxos de armazém, comercial, logística e suprimentos</p>
                  </div>
                </div>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-orange-50 text-[#EA580C] border border-orange-200">
                  Sistema Integrado
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
                {/* Funcionalidade 1: WMS */}
                <div className="p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-xs transition bg-slate-50/50 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-blue-100 text-blue-700">
                          <ListChecks className="w-4 h-4" />
                        </div>
                        <h3 className="text-xs font-bold text-slate-900">Operações WMS</h3>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                        {data.aguardandoSeparacao ?? 0} na fila
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2">
                      Separação guiada por código de barras, conferência cega e expedição de pedidos.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-200/60">
                    <Link href="/separacao" className="text-[11px] font-bold text-blue-600 hover:underline">
                      Separação
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/conferencia" className="text-[11px] font-bold text-blue-600 hover:underline">
                      Conferência
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/expedicao" className="text-[11px] font-bold text-blue-600 hover:underline">
                      Expedição →
                    </Link>
                  </div>
                </div>

                {/* Funcionalidade 2: Estoque & Armazenagem */}
                <div className="p-4 rounded-xl border border-slate-200 hover:border-emerald-300 hover:shadow-xs transition bg-slate-50/50 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
                          <Warehouse className="w-4 h-4" />
                        </div>
                        <h3 className="text-xs font-bold text-slate-900">Estoque & Armazenagem</h3>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {data.productsCount} SKUs
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2">
                      Controle físico por depósito, entradas, saídas manuais, transferências e auditoria.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-200/60">
                    <Link href="/estoque/confiabilidade" className="text-[11px] font-bold text-emerald-600 hover:underline">
                      Confiabilidade
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/estoque" className="text-[11px] font-bold text-emerald-600 hover:underline">
                      Saldos
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/inventario" className="text-[11px] font-bold text-emerald-600 hover:underline">
                      Inventário →
                    </Link>
                  </div>
                </div>

                {/* Funcionalidade 3: Vendas & Comercial */}
                <div className="p-4 rounded-xl border border-slate-200 hover:border-orange-300 hover:shadow-xs transition bg-slate-50/50 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-orange-100 text-[#EA580C]">
                          <ShoppingBag className="w-4 h-4" />
                        </div>
                        <h3 className="text-xs font-bold text-slate-900">Vendas & Comercial</h3>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-orange-50 text-[#EA580C] border border-orange-200">
                        {data.clientesCount ?? 0} clientes
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2">
                      Emissão de pedidos com reserva de estoque, base de clientes e comissões de vendedores.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-200/60">
                    <Link href="/vendas" className="text-[11px] font-bold text-[#EA580C] hover:underline">
                      Pedidos
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/vendas/novo" className="text-[11px] font-bold text-[#EA580C] hover:underline">
                      Novo Pedido
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/clientes" className="text-[11px] font-bold text-[#EA580C] hover:underline">
                      Clientes →
                    </Link>
                  </div>
                </div>

                {/* Funcionalidade 4: Logística & Rotas */}
                <div className="p-4 rounded-xl border border-slate-200 hover:border-purple-300 hover:shadow-xs transition bg-slate-50/50 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-purple-100 text-purple-700">
                          <Truck className="w-4 h-4" />
                        </div>
                        <h3 className="text-xs font-bold text-slate-900">Logística & Despacho</h3>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                        Frotas
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2">
                      Geração de romaneios de carga, roteirização de entregas e despacho por transportadora.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-200/60">
                    <Link href="/romaneios" className="text-[11px] font-bold text-purple-600 hover:underline">
                      Romaneios
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/rotas" className="text-[11px] font-bold text-purple-600 hover:underline">
                      Rotas
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/logistica/dashboard" className="text-[11px] font-bold text-purple-600 hover:underline">
                      Painel Frota →
                    </Link>
                  </div>
                </div>

                {/* Funcionalidade 5: Compras & Suprimentos */}
                <div className="p-4 rounded-xl border border-slate-200 hover:border-cyan-300 hover:shadow-xs transition bg-slate-50/50 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-cyan-100 text-cyan-700">
                          <ShoppingCart className="w-4 h-4" />
                        </div>
                        <h3 className="text-xs font-bold text-slate-900">Compras & Fornecedores</h3>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-50 text-cyan-700 border border-cyan-200">
                        Suprimentos
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2">
                      Pedidos de compra para reposição, homologação de fornecedores e recebimento físico.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-200/60">
                    <Link href="/compras" className="text-[11px] font-bold text-cyan-700 hover:underline">
                      Pedidos Compra
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/fornecedores" className="text-[11px] font-bold text-cyan-700 hover:underline">
                      Fornecedores
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/recebimento" className="text-[11px] font-bold text-cyan-700 hover:underline">
                      Recebimento →
                    </Link>
                  </div>
                </div>

                {/* Funcionalidade 6: Financeiro & Faturamento */}
                <div className="p-4 rounded-xl border border-slate-200 hover:border-emerald-300 hover:shadow-xs transition bg-slate-50/50 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
                          <DollarSign className="w-4 h-4" />
                        </div>
                        <h3 className="text-xs font-bold text-slate-900">Financeiro & Caixa</h3>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {data.valorTotalVendasMes ? `R$ ${data.valorTotalVendasMes.toLocaleString('pt-BR')}` : 'Caixa'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2">
                      Contas a pagar e receber, fluxo de caixa, controle de inadimplência e faturamento.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-200/60">
                    <Link href="/financeiro/dashboard" className="text-[11px] font-bold text-emerald-700 hover:underline">
                      Dashboard
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/financeiro/receber" className="text-[11px] font-bold text-emerald-700 hover:underline">
                      A Receber
                    </Link>
                    <span className="text-slate-300">•</span>
                    <Link href="/financeiro/pagar" className="text-[11px] font-bold text-emerald-700 hover:underline">
                      A Pagar →
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Bloco 4: Histórico de Movimentações e Ações Rápidas */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Coluna 1 e 2: Últimas Movimentações */}
              <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <History className="w-5 h-5 text-blue-600" />
                    <h3 className="font-bold text-slate-900 text-sm">Últimas Movimentações Registradas</h3>
                  </div>
                  <Link href="/estoque/historico" className="text-xs font-semibold text-blue-600 hover:underline">
                    Ver histórico completo →
                  </Link>
                </div>

                {!data.ultimasMovimentacoes || data.ultimasMovimentacoes.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <Boxes className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-700">Nenhuma movimentação física registrada até o momento</p>
                    <p className="text-[11px] text-slate-400 mt-1">O histórico será exibido aqui conforme mercadorias derem entrada ou saída.</p>
                    <Link
                      href="/estoque/entrada"
                      className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF5F15] hover:bg-[#EA580C] text-white text-xs font-bold transition shadow-xs"
                    >
                      <ArrowDownCircle className="w-3.5 h-3.5" />
                      + Dar Primeira Entrada de Mercadoria
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {data.ultimasMovimentacoes.map((mov) => (
                      <div key={mov.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-semibold text-slate-900 block">{mov.produto_nome}</span>
                          <span className="font-mono text-slate-400 text-[11px]">SKU: {mov.produto_sku}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-slate-900">
                            {mov.quantidade > 0 ? `+${mov.quantidade}` : mov.quantidade}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                            {mov.tipo}
                          </span>
                          <span className="text-slate-400 text-[10px]">
                            {new Date(mov.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Coluna 3: Ações Rápidas de Armazém */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
                <h3 className="font-bold text-slate-900 text-sm pb-3 border-b border-slate-100">
                  Operações Rápidas
                </h3>

                <div className="space-y-2.5">
                  <Link
                    href="/estoque/entrada"
                    className="p-3 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 flex items-center justify-between transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        <ArrowDownCircle className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 text-xs">Entrada de Mercadoria</div>
                        <div className="text-[11px] text-slate-400">Recebimento físico de produtos</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                  </Link>

                  <Link
                    href="/estoque/saida"
                    className="p-3 rounded-lg border border-slate-200 hover:border-rose-300 hover:bg-rose-50/50 flex items-center justify-between transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                        <ArrowUpCircle className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 text-xs">Saída de Estoque</div>
                        <div className="text-[11px] text-slate-400">Baixa manual com bloqueio de saldo</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                  </Link>

                  <Link
                    href="/estoque/transferencias"
                    className="p-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 flex items-center justify-between transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <ArrowLeftRight className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 text-xs">Transferências</div>
                        <div className="text-[11px] text-slate-400">Interna ou entre depósitos</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                  </Link>

                  <Link
                    href="/vendas/novo"
                    className="p-3 rounded-lg border border-slate-200 hover:border-orange-300 hover:bg-orange-50/50 flex items-center justify-between transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded bg-orange-50 text-[#EA580C] group-hover:bg-[#EA580C] group-hover:text-white transition-colors">
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 text-xs">Novo Pedido de Venda</div>
                        <div className="text-[11px] text-slate-400">Emissão e reserva de estoque</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                  </Link>

                  <Link
                    href="/clientes/novo"
                    className="p-3 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 flex items-center justify-between transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        <Users className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 text-xs">Novo Cliente</div>
                        <div className="text-[11px] text-slate-400">Cadastrar cliente e endereços</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
