'use client';

import React from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { ChangePasswordCard } from '@/components/auth/ChangePasswordCard';
import { InstallationChecklistCard } from '@/components/desktop/InstallationChecklistCard';
import { 
  Settings, 
  Building2, 
  Users, 
  ShieldCheck, 
  Database, 
  CheckCircle, 
  Clock, 
  ArrowRight,
  KeyRound,
  FileText
} from 'lucide-react';

export default function ConfiguracoesPage() {
  const { user } = useAuth();

  return (
    <AppLayout requiredPermission="COMPANY_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Settings className="w-7 h-7 text-blue-600" />
            Configurações do Sistema
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Parâmetros institucionais, políticas de acesso e segurança da sua distribuidora.
          </p>
        </div>

        {/* Atalhos Rápidos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            href="/empresa"
            className="p-5 bg-white rounded-xl border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-md transition-all group flex items-start justify-between"
          >
            <div className="flex items-start gap-4">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                  Dados da Empresa
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Razão Social, Nome Fantasia, CNPJ, Inscrição Estadual, telefone e endereço operacional.
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
          </Link>

          <Link
            href="/usuarios"
            className="p-5 bg-white rounded-xl border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-md transition-all group flex items-start justify-between"
          >
            <div className="flex items-start gap-4">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                  Controle de Usuários & Perfis
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Gerenciamento da equipe operacional, atribuição de perfis RBAC e ativação/desativação.
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
          </Link>
        </div>

        {/* Políticas de Segurança e Sessão Ativa */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">Segurança & Governança Ativa</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200/60">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Multi-tenancy</span>
              <p className="font-semibold text-slate-800 text-sm mt-1">Isolamento Rigoroso</p>
              <p className="text-xs text-slate-500 mt-1">
                Todas as consultas e mutações são vinculadas ao identificador único da sua organização.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200/60">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Perfil RBAC</span>
              <p className="font-semibold text-slate-800 text-sm mt-1">Perfil Ativo: {user?.role}</p>
              <p className="text-xs text-slate-500 mt-1">
                Permissões estritas validadas na camada de API backend.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200/60">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Auditoria</span>
              <p className="font-semibold text-slate-800 text-sm mt-1">Logs Operacionais</p>
              <p className="text-xs text-slate-500 mt-1">
                Rastreabilidade de criações, edições e alterações no banco.
              </p>
            </div>
          </div>

          {/* Dados da Sessão do Usuário */}
          <div className="bg-slate-50 rounded-lg p-4 text-xs space-y-2 border border-slate-200/80">
            <h4 className="font-semibold text-slate-700 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-slate-500" />
              Sessão Autenticada
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
              <div>
                <span className="text-slate-400">Usuário:</span> {user?.name} ({user?.email})
              </div>
              <div>
                <span className="text-slate-400">ID da Organização:</span>{' '}
                <span className="font-mono">{user?.organization_id}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Status de Implementação das Fases do SaaS */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileText className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900">Status das Fases do SaaS</h2>
          </div>

          <div className="space-y-3">
            {/* Fase 1 */}
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-emerald-900 text-sm">Fase 1: Fundação do Sistema</h4>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-emerald-200 text-emerald-800 rounded-full">
                    Ativa & Concluída
                  </span>
                </div>
                <p className="text-xs text-emerald-700 mt-1">
                  Autenticação e Sessão, Multi-Tenancy B2B, Gestão de Organizações, Usuários com perfis RBAC,
                  Catálogo de Categorias e Produtos com SKU/Valores/Parâmetros.
                </p>
              </div>
            </div>

            {/* Fases Seguintes */}
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-3">
              <Clock className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-slate-700 text-sm">Fase 2 em diante: Estoque, Pedidos & Operação</h4>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-slate-200 text-slate-600 rounded-full">
                    Próximas Fases
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Movimentações de estoque físico (entradas/saídas/ajustes), compras, fornecedores, clientes,
                  pedidos, fluxo de separação (picking), conferência e expedição.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Segurança: Alterar Senha de Acesso */}
        <ChangePasswordCard />

        {/* Checklist de Instalação e Banco Local */}
        <InstallationChecklistCard />
      </div>
    </AppLayout>
  );
}
