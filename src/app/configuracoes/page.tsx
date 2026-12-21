'use client';

import React, { useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { ChangePasswordCard } from '@/components/auth/ChangePasswordCard';
import { InstallationChecklistCard } from '@/components/desktop/InstallationChecklistCard';
import { ModulesManagerCard } from '@/components/desktop/ModulesManagerCard';
import { SystemUpdatesCard } from '@/components/desktop/SystemUpdatesCard';
import {
  Settings,
  Building2,
  Users,
  ShieldCheck,
  Database,
  ArrowRight,
  SlidersHorizontal,
  RefreshCw,
} from 'lucide-react';

type TabKey = 'modulos' | 'atualizacoes' | 'seguranca' | 'banco';

export default function ConfiguracoesPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('modulos');

  const tabs: { key: TabKey; label: string; icon: React.ElementType }[] = [
    { key: 'modulos', label: 'Módulos & Recursos', icon: SlidersHorizontal },
    { key: 'atualizacoes', label: 'Atualizações', icon: RefreshCw },
    { key: 'seguranca', label: 'Conta e Segurança', icon: ShieldCheck },
    { key: 'banco', label: 'Banco e Backup', icon: Database },
  ];

  return (
    <AppLayout requiredPermission="COMPANY_VIEW">
      <div className="space-y-4">
        {/* Header compacto */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Settings className="w-5 h-5 text-blue-600" />
              Configurações do Sistema
            </h1>
            <p className="text-xs text-slate-500">
              Personalize os módulos ativos, verifique atualizações, altere sua senha e faça backup local.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/empresa"
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Empresa</span>
            </Link>
            <Link
              href="/usuarios"
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span>Usuários</span>
            </Link>
          </div>
        </div>

        {/* Abas Horizontais */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 w-fit">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Conteúdo da Aba Selecionada */}
        {activeTab === 'modulos' && <ModulesManagerCard />}

        {activeTab === 'atualizacoes' && <SystemUpdatesCard />}

        {activeTab === 'seguranca' && (
          <div className="space-y-4">
            <ChangePasswordCard />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 bg-white rounded-xl border border-slate-200 text-xs">
                <div className="font-bold text-slate-800">Armazenamento Isolado</div>
                <p className="text-slate-500 mt-0.5">
                  Todos os dados ficam gravados localmente neste computador, sem depender de nuvem externa.
                </p>
              </div>
              <div className="p-3.5 bg-white rounded-xl border border-slate-200 text-xs">
                <div className="font-bold text-slate-800">Perfil Ativo: {user?.role || 'ADMIN'}</div>
                <p className="text-slate-500 mt-0.5">
                  Gerencie permissões e contas da equipe em{' '}
                  <Link href="/usuarios" className="text-blue-600 font-semibold hover:underline inline-flex items-center gap-0.5">
                    Usuários <ArrowRight className="w-3 h-3" />
                  </Link>
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'banco' && <InstallationChecklistCard />}
      </div>
    </AppLayout>
  );
}
