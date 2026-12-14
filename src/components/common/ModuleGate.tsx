'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Lock, 
  ArrowLeft, 
  ShieldAlert, 
  ExternalLink,
  Crown,
  Boxes,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '@/components/layout/AppLayout';
import { SaaSModuleKey } from '@/lib/db/types';

interface ModuleGateProps {
  module: SaaSModuleKey;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  fallback?: React.ReactNode;
}

const MODULE_NAMES: Record<SaaSModuleKey, { name: string; description: string }> = {
  cadastros: {
    name: 'Cadastros Base',
    description: 'Catálogo de produtos, categorias, fornecedores e clientes.',
  },
  estoque: {
    name: 'Estoque & Armazenagem',
    description: 'Múltiplos depósitos, movimentações, saldos e inventários.',
  },
  compras: {
    name: 'Compras & Suprimentos',
    description: 'Cotações, pedidos de compra e recebimento de mercadorias.',
  },
  vendas: {
    name: 'Vendas & Comercial',
    description: 'Pedidos de venda, tabela de preços, vendedores e clientes.',
  },
  wms: {
    name: 'WMS Avançado',
    description: 'Fila de separação cega, conferência, embalagem e expedição.',
  },
  logistica: {
    name: 'Logística & Entregas',
    description: 'Romaneios de carga, rotas otimizadas, frotas e comprovantes.',
  },
  financeiro: {
    name: 'Financeiro & Faturamento',
    description: 'Contas a pagar/receber, fluxo de caixa e relatórios de DRE.',
  },
  relatorios: {
    name: 'Relatórios Gerenciais',
    description: 'Métricas de giro, curvas ABC e rentabilidade por canal.',
  },
};

/**
 * Componente de proteção visual para páginas ou blocos de interface
 * que exigem um módulo específico contratado no plano da distribuidora.
 */
export function ModuleGate({
  module,
  title,
  description,
  children,
  fallback,
}: ModuleGateProps) {
  const { organization, user, hasModule } = useAuth();

  // Super Admin tem acesso irrestrito a todos os módulos
  if (user?.is_super_admin) {
    return <>{children}</>;
  }

  // Verifica se a organização possui o módulo habilitado
  const isEnabled = hasModule ? hasModule(module) : true;

  if (isEnabled) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  const moduleInfo = MODULE_NAMES[module] || {
    name: module,
    description: 'Recurso complementar da plataforma.',
  };

  const planName = organization?.plan_id ? organization.plan_id.toUpperCase() : 'BÁSICO';

  return (
    <div className="w-full max-w-3xl mx-auto my-8 p-6 sm:p-10 bg-white border border-slate-200 rounded-2xl shadow-xl text-center relative overflow-hidden">
      {/* Glow de fundo */}
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

      {/* Ícone de Cadeado */}
      <div className="relative inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 mb-5 shadow-sm">
        <Lock className="w-8 h-8" />
        <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-amber-500 text-[9px] font-bold text-white items-center justify-center">
            ★
          </span>
        </span>
      </div>

      {/* Título e Subtítulo */}
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold mb-3 border border-indigo-200">
        <Crown className="w-3.5 h-3.5 text-amber-500" />
        <span>Módulo Opcional OmniStock SaaS</span>
      </div>

      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
        {title || `Módulo ${moduleInfo.name} não contratado`}
      </h2>

      <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
        {description || (
          <>
            O módulo <strong>{moduleInfo.name}</strong> não está habilitado no plano atual (<strong>{planName}</strong>) da sua distribuidora (<strong>{organization?.nome_fantasia || 'Sua Empresa'}</strong>).
          </>
        )}
      </p>

      {/* Detalhes do Módulo */}
      <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-left max-w-md mx-auto">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
          O que este módulo adiciona à sua operação:
        </span>
        <p className="text-xs text-slate-700 leading-relaxed">
          {moduleInfo.description}
        </p>
      </div>

      {/* Ações */}
      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link
          href="/dashboard"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition shadow-xs"
        >
          <ArrowLeft className="w-4 h-4 text-slate-500" />
          <span>Voltar ao Dashboard</span>
        </Link>

        <a
          href="https://wa.me/5511999999999?text=Ol%C3%A1,%20gostaria%20de%20fazer%20um%20upgrade%20no%20meu%20plano%20OmniStock"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold text-xs shadow-md shadow-orange-500/25 transition"
        >
          <Crown className="w-4 h-4 text-amber-300" />
          <span>Solicitar Upgrade do Plano</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-70" />
        </a>
      </div>

      <p className="text-[11px] text-slate-400 mt-6">
        Se você já realizou o upgrade, solicite ao Super Administrador da plataforma para sincronizar sua licença.
      </p>
    </div>
  );
}

export default ModuleGate;
