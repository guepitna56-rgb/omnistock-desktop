'use client';

import React, { useState } from 'react';
import { 
  X, 
  Printer, 
  Copy, 
  Check, 
  ExternalLink, 
  Share2, 
  Building2, 
  CheckCircle2, 
  Calendar, 
  ShieldCheck, 
  Boxes, 
  Users, 
  Warehouse, 
  DollarSign, 
  Package,
  Layers,
  Phone,
  Mail,
  MapPin,
  Clock,
  ArrowRight
} from 'lucide-react';
import { SaaSQuote, SaaSModuleKey } from '@/lib/db/types';
import { OmniStockLogo } from '@/components/common/OmniStockLogo';

const MODULE_TITLES: Record<SaaSModuleKey, { name: string; desc: string }> = {
  cadastros: {
    name: 'Cadastros Base & Catálogo',
    desc: 'Gestão completa de SKUs, categorias, marcas, clientes, fornecedores e tabelas de preço.',
  },
  estoque: {
    name: 'Estoque & Armazenagem Multidepósito',
    desc: 'Saldos em tempo real, endereçamento de picking, transferências internas e inventário físico.',
  },
  vendas: {
    name: 'Gestão Comercial & Pedidos de Venda',
    desc: 'Emissão ágil de pedidos, regras de crédito, limites de desconto e esteira de aprovação.',
  },
  compras: {
    name: 'Compras & Suprimentos',
    desc: 'Cotações integradas, ordens de compra para reposição e conferência no recebimento.',
  },
  wms: {
    name: 'WMS Avançado & Separação (Picking)',
    desc: 'Filas inteligentes de separação, conferência cega via coletor/código de barras e expedição.',
  },
  logistica: {
    name: 'Logística, Frotas & Roteirização',
    desc: 'Emissão de romaneios de entrega, rotas otimizadas e painel de entregas do motorista.',
  },
  financeiro: {
    name: 'Financeiro, Contas & Fluxo de Caixa',
    desc: 'Contas a pagar/receber, conciliação, DFC em tempo real e cálculo automático de comissões.',
  },
  relatorios: {
    name: 'Relatórios Gerenciais & Business Intelligence',
    desc: 'Curva ABC de vendas e estoque, margens de rentabilidade por produto e análises de desempenho.',
  },
};

interface QuoteLetterheadModalProps {
  quote: SaaSQuote | null;
  isOpen: boolean;
  onClose: () => void;
  onProvisionRequest?: (quote: SaaSQuote) => void;
}

export default function QuoteLetterheadModal({
  quote,
  isOpen,
  onClose,
  onProvisionRequest,
}: QuoteLetterheadModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !quote) return null;

  const publicUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/proposta/${quote.id}` 
    : `/proposta/${quote.id}`;

  const handleCopyLink = () => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const shareText = `Olá! Segue a proposta comercial da plataforma OmniStock SaaS para ${quote.client_trade_name || quote.client_name}: ${publicUrl}`;
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString('pt-BR');
    } catch {
      return dateString;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      {/* Estilos específicos de impressão para PDF/A4 */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #print-document, #print-document * {
            visibility: visible;
          }
          #print-document {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            color: #1e293b !important;
            padding: 0 !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full max-h-[94vh] flex flex-col shadow-2xl overflow-hidden ring-1 ring-white/10">
        
        {/* Barra Superior de Ações (Oculta na Impressão) */}
        <div className="no-print px-6 py-3.5 border-b border-slate-800 bg-slate-900/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950/80 px-2.5 py-1 rounded-lg border border-indigo-900">
              {quote.quote_number}
            </span>
            <span className="text-xs text-slate-400 hidden sm:inline">•</span>
            <span className="text-xs text-slate-300 font-semibold truncate max-w-[200px] sm:max-w-none">
              {quote.client_trade_name || quote.client_name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Link Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Copiar Link Público</span>
                </>
              )}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950 hover:bg-emerald-900 text-emerald-300 text-xs font-semibold border border-emerald-800 transition"
            >
              <Share2 className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/30 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir / PDF</span>
            </button>

            {quote.status !== 'APROVADO' && onProvisionRequest && (
              <button
                onClick={() => {
                  onClose();
                  onProvisionRequest(quote);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-600/30 transition cursor-pointer"
              >
                <span>Aprovar & Provisionar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Corpo do Documento Timbrado */}
        <div className="p-6 sm:p-10 overflow-y-auto flex-1 bg-slate-950/40">
          
          <div
            id="print-document"
            className="max-w-3xl mx-auto bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 p-8 sm:p-12 shadow-xl print:bg-white print:text-slate-900 print:border-none print:shadow-none"
          >
            
            {/* 1. CABEÇALHO TIMBRADO OMNISTOCK */}
            <div className="border-b-2 border-[#FF5F15]/60 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <OmniStockLogo variant="full" theme="dark" size="md" showSubtitle={true} subtitle="Plataforma de Gestão de Distribuidoras, ERP & WMS" />
              </div>

              <div className="text-left sm:text-right font-mono text-xs text-slate-400 print:text-slate-600">
                <div className="font-bold text-white print:text-slate-900 text-sm">
                  {quote.quote_number}
                </div>
                <div>Emissão: {formatDate(quote.created_at)}</div>
                <div className="text-indigo-400 print:text-indigo-600 font-semibold">
                  Válido até: {formatDate(quote.valid_until)}
                </div>
              </div>
            </div>

            {/* 2. DADOS DO CLIENTE PROSPECT */}
            <div className="mt-6 p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 print:bg-slate-50 print:border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 print:text-indigo-600 block mb-2">
                Destinatário da Proposta Comercial
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 print:text-slate-500 block text-[11px]">Razão Social:</span>
                  <span className="font-bold text-white print:text-slate-900">{quote.client_name}</span>
                  {quote.client_trade_name && (
                    <div className="text-slate-400 print:text-slate-600 text-[11px]">
                      Nome Fantasia: {quote.client_trade_name}
                    </div>
                  )}
                  {quote.client_document && (
                    <div className="font-mono text-slate-400 print:text-slate-600 text-[11px]">
                      CNPJ/CPF: {quote.client_document}
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-slate-400 print:text-slate-500 block text-[11px]">Contato & Localidade:</span>
                  <div className="text-slate-200 print:text-slate-800">{quote.client_email}</div>
                  {quote.client_phone && (
                    <div className="text-slate-300 print:text-slate-700">{quote.client_phone}</div>
                  )}
                  {(quote.city || quote.state) && (
                    <div className="text-slate-400 print:text-slate-600 text-[11px]">
                      {quote.city}{quote.city && quote.state ? ' - ' : ''}{quote.state}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 3. RESUMO EXECUTIVO DO ESCOPO */}
            <div className="mt-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white print:text-slate-900 flex items-center gap-2">
                <Boxes className="w-4 h-4 text-indigo-400 print:text-indigo-600" />
                1. Dimensionamento Técnico da Operação
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/80 print:bg-slate-50 print:border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase block">Volume de SKUs</span>
                  <span className="text-base font-extrabold text-white print:text-slate-900 font-mono">
                    {quote.skus_count.toLocaleString('pt-BR')}
                  </span>
                  <span className="text-[10px] text-slate-500 block">produtos</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/80 print:bg-slate-50 print:border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase block">Usuários Ativos</span>
                  <span className="text-base font-extrabold text-white print:text-slate-900 font-mono">
                    {quote.users_count}
                  </span>
                  <span className="text-[10px] text-slate-500 block">operadores</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/80 print:bg-slate-50 print:border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase block">Galpões / Depósitos</span>
                  <span className="text-base font-extrabold text-white print:text-slate-900 font-mono">
                    {quote.warehouses_count}
                  </span>
                  <span className="text-[10px] text-slate-500 block">centros de dist.</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/80 print:bg-slate-50 print:border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase block">Ciclo de Faturamento</span>
                  <span className="text-base font-extrabold text-indigo-400 print:text-indigo-600 font-mono">
                    {quote.billing_cycle}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {quote.billing_cycle === 'ANUAL' ? '15% de desconto' : 'recorrência'}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. ESCOPO DOS MÓDULOS CONTRATADOS */}
            <div className="mt-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white print:text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400 print:text-indigo-600" />
                2. Módulos & Funcionalidades Inclusas no Plano
              </h2>

              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quote.selected_modules.map((modKey) => {
                  const info = MODULE_TITLES[modKey] || { name: modKey, desc: 'Funcionalidade da plataforma' };
                  return (
                    <div
                      key={modKey}
                      className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/80 print:bg-slate-50 print:border-slate-200 flex items-start gap-2.5"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 print:text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-xs font-bold text-white print:text-slate-900 block leading-tight">
                          {info.name}
                        </span>
                        <p className="text-[11px] text-slate-400 print:text-slate-600 leading-snug mt-0.5">
                          {info.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 5. QUADRO DE VALORES DE INVESTIMENTO */}
            <div className="mt-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white print:text-slate-900 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-indigo-400 print:text-indigo-600" />
                3. Proposta de Investimento
              </h2>

              <div className="mt-3 rounded-2xl bg-gradient-to-br from-indigo-950/30 to-slate-950 border border-indigo-500/30 print:bg-slate-50 print:border-slate-300 p-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  
                  {/* Mensalidade */}
                  <div>
                    <span className="text-xs text-slate-400 print:text-slate-600 font-semibold block uppercase">
                      Mensalidade do Software (SaaS)
                    </span>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-sm text-slate-400 print:text-slate-500 font-mono">R$</span>
                      <span className="text-3xl sm:text-4xl font-black text-white print:text-slate-900 font-mono">
                        {quote.monthly_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-xs text-slate-400 print:text-slate-500">/mês</span>
                    </div>

                    {quote.discount_percent > 0 && (
                      <div className="mt-1 text-[11px] text-emerald-400 print:text-emerald-700 font-medium">
                        * Inclui desconto comercial negociado de {quote.discount_percent}%
                      </div>
                    )}

                    {quote.billing_cycle === 'ANUAL' && (
                      <div className="mt-2 text-xs text-slate-300 print:text-slate-700 font-mono">
                        Investimento anual: R$ {quote.annual_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / ano
                      </div>
                    )}
                  </div>

                  {/* Setup / Implantação */}
                  <div className="sm:border-l sm:border-slate-800 print:sm:border-slate-300 sm:pl-6">
                    <span className="text-xs text-slate-400 print:text-slate-600 font-semibold block uppercase">
                      Implantação & Treinamento (Setup)
                    </span>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-sm text-slate-400 print:text-slate-500 font-mono">R$</span>
                      <span className="text-3xl sm:text-4xl font-black text-indigo-400 print:text-indigo-700 font-mono">
                        {quote.setup_fee.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-xs text-slate-400 print:text-slate-500">(taxa única)</span>
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400 print:text-slate-600 leading-snug">
                      Configuração da distribuidora, parametrização dos módulos, importação de dados e treinamento da equipe.
                    </p>
                  </div>

                </div>
              </div>
            </div>

            {/* 6. OBSERVAÇÕES & TERMOS DE ADESÃO */}
            {quote.notes && (
              <div className="mt-6 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 print:bg-slate-50 print:border-slate-200 text-xs">
                <span className="font-bold text-slate-300 print:text-slate-700 block mb-1">Observações Comerciais:</span>
                <p className="text-slate-400 print:text-slate-600 italic leading-relaxed">
                  "{quote.notes}"
                </p>
              </div>
            )}

            {/* 7. TERMOS GERAIS & GARANTIAS */}
            <div className="mt-8 pt-6 border-t border-slate-800 print:border-slate-300 text-[11px] text-slate-400 print:text-slate-600 space-y-1.5 leading-relaxed">
              <p>• <strong>Garantia de Disponibilidade (SLA):</strong> 99.9% de uptime com infraestrutura em nuvem de alta performance e redundância.</p>
              <p>• <strong>Segurança & Backups:</strong> Rotinas diárias de backup de segurança e criptografia de ponta a ponta.</p>
              <p>• <strong>Validade da Proposta:</strong> As condições e valores apresentados são válidos até <strong>{formatDate(quote.valid_until)}</strong>.</p>
            </div>

            {/* 8. ASSINATURA EXECUTIVA */}
            <div className="mt-12 pt-8 border-t border-slate-800 print:border-slate-300 grid grid-cols-2 gap-8 text-center text-xs">
              <div>
                <div className="border-b border-slate-700 print:border-slate-400 pb-1 mb-1 font-semibold text-white print:text-slate-900">
                  OmniStock SaaS Platform
                </div>
                <span className="text-[11px] text-slate-500">Diretoria Comercial SaaS</span>
              </div>

              <div>
                <div className="border-b border-slate-700 print:border-slate-400 pb-1 mb-1 font-semibold text-white print:text-slate-900">
                  {quote.client_trade_name || quote.client_name}
                </div>
                <span className="text-[11px] text-slate-500">De Acordo / Assinatura do Cliente</span>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
