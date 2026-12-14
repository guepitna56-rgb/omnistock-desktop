'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Printer, 
  Share2, 
  Check, 
  Copy, 
  Building2, 
  CheckCircle2, 
  ShieldCheck, 
  Boxes, 
  Users, 
  Warehouse, 
  DollarSign, 
  Percent, 
  Package, 
  Layers, 
  MessageCircle, 
  Clock, 
  ArrowRight,
  TrendingUp,
  Truck,
  ShoppingCart,
  BarChart3,
  Calendar,
  Phone,
  Mail,
  ChevronRight,
  FileCheck
} from 'lucide-react';
import { SaaSQuote, SaaSModuleKey, QuoteStatus } from '@/lib/db/types';
import { OmniStockLogo } from '@/components/common/OmniStockLogo';

const MODULE_DETAILS: Record<SaaSModuleKey, { name: string; desc: string; icon: any; color: string }> = {
  cadastros: {
    name: 'Cadastros Base & Catálogo',
    desc: 'Catálogo unificado de produtos, categorias, unidades de medida, clientes e fornecedores.',
    icon: Package,
    color: 'text-blue-400 bg-blue-950/40 border-blue-800',
  },
  estoque: {
    name: 'Estoque & Armazenagem Multidepósito',
    desc: 'Controle em tempo real de saldos, inventário físico, transferências entre depósitos e alertas de estoque mínimo.',
    icon: Boxes,
    color: 'text-indigo-400 bg-indigo-950/40 border-indigo-800',
  },
  vendas: {
    name: 'Gestão Comercial & Pedidos de Venda',
    desc: 'Emissão ágil de pedidos, tabelas de preços personalizadas, esteira de aprovação e carteira de clientes.',
    icon: TrendingUp,
    color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800',
  },
  compras: {
    name: 'Compras & Gestão de Fornecedores',
    desc: 'Cotações de preços com múltiplos fornecedores, ordens de compra e conferência automática na entrada.',
    icon: ShoppingCart,
    color: 'text-amber-400 bg-amber-950/40 border-amber-800',
  },
  wms: {
    name: 'WMS Avançado & Separação (Picking)',
    desc: 'Fila inteligente de separação, conferência cega via código de barras, embalagem e redução drástica de erros.',
    icon: Warehouse,
    color: 'text-purple-400 bg-purple-950/40 border-purple-800',
  },
  logistica: {
    name: 'Logística, Frotas & Roteirização',
    desc: 'Montagem de romaneios de entrega, rotas otimizadas por região, painel do motorista e comprovantes de entrega.',
    icon: Truck,
    color: 'text-cyan-400 bg-cyan-950/40 border-cyan-800',
  },
  financeiro: {
    name: 'Financeiro, Contas & Fluxo de Caixa',
    desc: 'Contas a pagar e receber, fluxo de caixa em tempo real, DFC, conciliação e comissões automáticas de vendedores.',
    icon: DollarSign,
    color: 'text-green-400 bg-green-950/40 border-green-800',
  },
  relatorios: {
    name: 'Relatórios Gerenciais & Business Intelligence',
    desc: 'Curva ABC de vendas e estoque, margens de rentabilidade líquida por SKU e relatórios operacionais exportáveis.',
    icon: BarChart3,
    color: 'text-rose-400 bg-rose-950/40 border-rose-800',
  },
};

const STATUS_LABELS: Record<QuoteStatus, { label: string; text: string; bg: string; border: string }> = {
  RASCUNHO: {
    label: 'Proposta em Elaboração',
    text: 'text-slate-300',
    bg: 'bg-slate-800/80',
    border: 'border-slate-700',
  },
  ENVIADO: {
    label: 'Proposta Aberta / Em Negociação',
    text: 'text-blue-300',
    bg: 'bg-blue-950/80',
    border: 'border-blue-700',
  },
  APROVADO: {
    label: 'Proposta Aprovada & Contratada',
    text: 'text-emerald-300',
    bg: 'bg-emerald-950/80',
    border: 'border-emerald-700',
  },
  RECUSADO: {
    label: 'Proposta Não Concretizada',
    text: 'text-rose-300',
    bg: 'bg-rose-950/80',
    border: 'border-rose-700',
  },
  EXPIRADO: {
    label: 'Validade Expirada',
    text: 'text-amber-300',
    bg: 'bg-amber-950/80',
    border: 'border-amber-700',
  },
};

interface PublicProposalViewProps {
  quote: SaaSQuote;
}

export default function PublicProposalView({ quote }: PublicProposalViewProps) {
  const [copied, setCopied] = useState(false);

  const statusStyle = STATUS_LABELS[quote.status] || STATUS_LABELS.ENVIADO;

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  // WhatsApp CTA
  const whatsappMsg = `Olá! Recebi a proposta comercial *${quote.quote_number}* da OmniStock para a distribuidora *${quote.client_trade_name || quote.client_name}* e gostaria de tirar dúvidas / prosseguir com a ativação.`;
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappMsg)}`;

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('pt-BR');
    } catch {
      return dateStr;
    }
  };

  // Calcular dias restantes de validade
  const daysLeft = (() => {
    if (!quote.valid_until) return 0;
    const diff = new Date(quote.valid_until).getTime() - new Date().getTime();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  })();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-600 selection:text-white">
      {/* CSS para Impressão */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #proposal-print-area, #proposal-print-area * {
            visibility: visible;
          }
          #proposal-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            color: #0f172a !important;
            padding: 0 !important;
          }
          .no-print-area {
            display: none !important;
          }
        }
      `}</style>

      {/* Header Fixo / Barra Superior */}
      <header className="no-print-area border-b border-slate-800 bg-[#0B1B2D]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <OmniStockLogo variant="full" theme="dark" size="sm" />
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}>
              {statusStyle.label}
            </span>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
              title="Copiar link desta proposta"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 hidden sm:inline">Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Copiar Link</span>
                </>
              )}
            </button>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
              title="Imprimir ou Salvar PDF"
            >
              <Printer className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Imprimir / PDF</span>
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-600/30 transition cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Falar com Consultor</span>
            </a>
          </div>
        </div>
      </header>

      {/* Banner de Validade */}
      {quote.status !== 'APROVADO' && (
        <div className="no-print-area bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-900 border-b border-indigo-900/50 py-2.5 px-4 text-center text-xs">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-2">
            <span className="text-indigo-400 font-semibold flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Condições comerciais reservadas:
            </span>
            <span className="text-slate-300">
              Válidas até <strong>{formatDate(quote.valid_until)}</strong>
            </span>
            {daysLeft > 0 ? (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {daysLeft} {daysLeft === 1 ? 'dia restante' : 'dias restantes'}
              </span>
            ) : (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
                Expirando hoje
              </span>
            )}
          </div>
        </div>
      )}

      {/* Conteúdo Principal */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        
        <div id="proposal-print-area" className="space-y-10">

          {/* 1. TÍTULO & APRESENTAÇÃO */}
          <div className="text-center space-y-3">
            <div className="flex justify-center mb-4">
              <OmniStockLogo variant="full" theme="dark" size="lg" />
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5F15]/10 border border-[#FF5F15]/20 text-[#FF7A38] text-xs font-semibold">
              <Building2 className="w-3.5 h-3.5 text-[#FF7A38]" />
              <span>Proposta Comercial • {quote.quote_number}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Estrutura de Gestão e Estoque para <br className="hidden sm:block" />
              <span className="bg-gradient-to-r from-indigo-400 via-violet-300 to-emerald-400 bg-clip-text text-transparent">
                {quote.client_trade_name || quote.client_name}
              </span>
            </h1>

            <p className="text-sm text-slate-400 max-w-2xl mx-auto leading-relaxed">
              Solução completa de gestão em nuvem com ERP, controle multidepósito, WMS e logística integrada, desenhada especificamente para a escala e complexidade da sua operação.
            </p>
          </div>

          {/* 2. CARD DO DESTINATÁRIO */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl ring-1 ring-white/5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center font-bold">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 block">
                    Empresa Beneficiária
                  </span>
                  <h3 className="text-lg font-bold text-white">
                    {quote.client_trade_name || quote.client_name}
                  </h3>
                  {quote.client_trade_name && (
                    <p className="text-xs text-slate-400">{quote.client_name}</p>
                  )}
                </div>
              </div>

              <div className="text-left sm:text-right font-mono text-xs text-slate-400 space-y-0.5">
                {quote.client_document && (
                  <div>CNPJ/CPF: <strong className="text-slate-200">{quote.client_document}</strong></div>
                )}
                {quote.client_email && (
                  <div>E-mail: <strong className="text-slate-200">{quote.client_email}</strong></div>
                )}
                {quote.city && (
                  <div>Localidade: <strong className="text-slate-200">{quote.city}{quote.state ? `/${quote.state}` : ''}</strong></div>
                )}
              </div>
            </div>

            {/* 3. DIMENSIONAMENTO DA OPERAÇÃO */}
            <div className="mt-6">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-3">
                Dimensionamento Contratado
              </span>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80">
                  <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold mb-1">
                    <Boxes className="w-4 h-4" />
                    <span>Catálogo SKUs</span>
                  </div>
                  <span className="text-2xl font-black text-white font-mono">
                    {quote.skus_count.toLocaleString('pt-BR')}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">itens cadastrados</p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80">
                  <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold mb-1">
                    <Users className="w-4 h-4" />
                    <span>Operadores</span>
                  </div>
                  <span className="text-2xl font-black text-white font-mono">
                    {quote.users_count}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">usuários simultâneos</p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80">
                  <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold mb-1">
                    <Warehouse className="w-4 h-4" />
                    <span>Depósitos</span>
                  </div>
                  <span className="text-2xl font-black text-white font-mono">
                    {quote.warehouses_count}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">centros físicos</p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80">
                  <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold mb-1">
                    <Calendar className="w-4 h-4" />
                    <span>Ciclo Contratado</span>
                  </div>
                  <span className="text-2xl font-black text-emerald-400 font-mono">
                    {quote.billing_cycle}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {quote.billing_cycle === 'ANUAL' ? 'Com 15% de desconto' : 'Mensal recorrente'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4. ESCOPO DOS MÓDULOS INCLUSOS */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-indigo-400" />
                  <span>Escopo de Funcionalidades & Módulos Inclusos</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Sua distribuidora terá acesso completo às seguintes ferramentas integradas:
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-800 hidden sm:inline">
                {quote.selected_modules.length} módulos habilitados
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quote.selected_modules.map((modKey) => {
                const info = MODULE_DETAILS[modKey] || {
                  name: modKey,
                  desc: 'Módulo operacional OmniStock.',
                  icon: Package,
                  color: 'text-indigo-400 bg-indigo-950/40 border-indigo-800',
                };
                const Icon = info.icon;

                return (
                  <div
                    key={modKey}
                    className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition flex items-start gap-4"
                  >
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${info.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-white">{info.name}</h4>
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Incluso
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {info.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5. QUADRO DE INVESTIMENTO EM DESTAQUE */}
          <div className="rounded-3xl bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-900 border border-indigo-500/40 p-6 sm:p-10 shadow-2xl relative overflow-hidden ring-1 ring-white/10">
            
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider mb-2">
              <DollarSign className="w-4 h-4" />
              <span>Proposta de Investimento e Retorno</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mt-4">
              
              {/* Coluna da Mensalidade: 7 colunas */}
              <div className="lg:col-span-7 space-y-4">
                <span className="text-xs text-slate-400 font-semibold block uppercase">
                  Mensalidade do Software (SaaS Cloud)
                </span>

                <div className="flex items-baseline gap-2">
                  <span className="text-lg sm:text-2xl text-slate-400 font-mono">R$</span>
                  <span className="text-4xl sm:text-6xl font-black text-white font-mono tracking-tight">
                    {quote.monthly_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                  <span className="text-xs sm:text-sm text-slate-400">/mês</span>
                </div>

                {quote.discount_percent > 0 && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
                    <Percent className="w-3.5 h-3.5" />
                    Desconto comercial de {quote.discount_percent}% aplicado
                  </div>
                )}

                {quote.billing_cycle === 'ANUAL' && (
                  <p className="text-xs text-slate-300 font-mono">
                    Investimento anual consolidado: R$ {quote.annual_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / ano
                  </p>
                )}

                {quote.notes && (
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-300 italic">
                    "{quote.notes}"
                  </div>
                )}
              </div>

              {/* Coluna da Taxa de Setup / Implantação: 5 colunas */}
              <div className="lg:col-span-5 bg-slate-950/80 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div>
                  <span className="text-xs text-slate-400 font-semibold block uppercase">
                    Taxa Única de Setup & Onboarding
                  </span>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-xs text-slate-400 font-mono">R$</span>
                    <span className="text-3xl font-extrabold text-indigo-400 font-mono">
                      {quote.setup_fee.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-xs text-slate-500">(taxa única)</span>
                  </div>
                </div>

                <ul className="text-xs text-slate-300 space-y-2 pt-2 border-t border-slate-800/80">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Configuração do ambiente e banco de dados</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Importação inicial de produtos e clientes</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Treinamento remoto para toda a equipe</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Acompanhamento no primeiro inventário</span>
                  </li>
                </ul>
              </div>

            </div>

          </div>

          {/* 6. GARANTIAS & COMPROMISSO OMNISTOCK */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
              <ShieldCheck className="w-6 h-6 text-indigo-400 mb-2.5" />
              <h4 className="text-sm font-bold text-white">SLA 99.9% de Uptime</h4>
              <p className="text-xs text-slate-400 mt-1">
                Servidores em nuvem de alta confiabilidade com replicação de dados e monitoramento 24/7.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
              <FileCheck className="w-6 h-6 text-emerald-400 mb-2.5" />
              <h4 className="text-sm font-bold text-white">Backups Diários</h4>
              <p className="text-xs text-slate-400 mt-1">
                Cópia de segurança automática de todos os cadastros, saldos e movimentações financeiras.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
              <MessageCircle className="w-6 h-6 text-cyan-400 mb-2.5" />
              <h4 className="text-sm font-bold text-white">Suporte Direto</h4>
              <p className="text-xs text-slate-400 mt-1">
                Atendimento consultivo especializado para o segmento de distribuição atacadista e logística.
              </p>
            </div>
          </div>

        </div>

        {/* 7. BOX FINAL DE AÇÃO / ACEITE */}
        <div className="no-print-area bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 rounded-3xl p-6 sm:p-8 text-center space-y-4">
          <h3 className="text-xl font-bold text-white">
            Pronto para impulsionar a operação da sua distribuidora?
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Fale diretamente com nossa diretoria comercial pelo WhatsApp ou imprima esta proposta para aprovação interna.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-900/40 inline-flex items-center gap-2 transition cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Aceitar Proposta & Falar no WhatsApp</span>
            </a>

            <button
              onClick={handlePrint}
              className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 inline-flex items-center gap-2 transition cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-400" />
              <span>Imprimir / Salvar em PDF</span>
            </button>
          </div>
        </div>

        {/* Rodapé */}
        <footer className="pt-8 border-t border-slate-800/80 text-center text-xs text-slate-500 space-y-1">
          <p>OmniStock SaaS Cloud • Gestão Especializada para Distribuidoras e Centros de Distribuição</p>
          <p className="text-[11px] text-slate-600">Este documento é confidencial e destinado exclusivamente ao destinatário.</p>
        </footer>

      </main>
    </div>
  );
}
