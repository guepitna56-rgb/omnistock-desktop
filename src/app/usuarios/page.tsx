'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { UserRole, UserStatus } from '@/lib/db/types';
import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  Shield, 
  DollarSign, 
  ShoppingBag, 
  Boxes, 
  Truck, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Key, 
  Copy, 
  Check, 
  Edit, 
  Trash2, 
  Lock, 
  RefreshCw, 
  ArrowRight, 
  ExternalLink, 
  UserCheck, 
  UserX, 
  Sparkles,
  Phone,
  Mail,
  Building2,
  X
} from 'lucide-react';

interface UserItem {
  id: string;
  nome: string;
  email: string;
  telefone?: string;
  cargo: string;
  perfil: UserRole;
  status: UserStatus;
  ultimo_acesso?: string;
  created_at: string;
}

interface RoleConfig {
  key: UserRole;
  title: string;
  badge: string;
  description: string;
  dashboardName: string;
  dashboardRoute: string;
  defaultCargo: string;
  icon: React.ComponentType<{ className?: string }>;
  color: {
    bg: string;
    text: string;
    border: string;
    badgeBg: string;
    iconBg: string;
  };
  modulesIncluded: string[];
}

const DASHBOARD_ROLES: RoleConfig[] = [
  {
    key: 'FINANCEIRO',
    title: 'Financeiro & Faturamento',
    badge: 'Portal Financeiro',
    description: 'Contas a pagar, contas a receber, fluxo de caixa, conciliação e comissões.',
    dashboardName: 'Painel Financeiro',
    dashboardRoute: '/financeiro/dashboard',
    defaultCargo: 'Analista Financeiro / Controller',
    icon: DollarSign,
    color: {
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-500',
      border: 'border-emerald-500/30',
      badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      iconBg: 'bg-emerald-100 text-emerald-700',
    },
    modulesIncluded: ['Contas a Pagar/Receber', 'Fluxo de Caixa', 'Comissões', 'DRE & Faturamento']
  },
  {
    key: 'VENDEDOR',
    title: 'Vendas & Comercial',
    badge: 'Painel Comercial',
    description: 'Emissão e acompanhamento de pedidos de venda, base de clientes e reserva de saldo.',
    dashboardName: 'Painel de Vendas',
    dashboardRoute: '/vendas/dashboard',
    defaultCargo: 'Consultor Comercial / Vendedor',
    icon: ShoppingBag,
    color: {
      bg: 'bg-amber-500/10',
      text: 'text-amber-500',
      border: 'border-amber-500/30',
      badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
      iconBg: 'bg-amber-100 text-amber-700',
    },
    modulesIncluded: ['Pedidos de Venda', 'Base de Clientes', 'Catálogo de Produtos', 'Comissões']
  },
  {
    key: 'OPERADOR',
    title: 'Operação de Estoque & WMS',
    badge: 'Painel de Operações',
    description: 'Entradas de notas, conferência cega, separação de pedidos (picking) e inventário.',
    dashboardName: 'Painel de Operações',
    dashboardRoute: '/operacao/dashboard',
    defaultCargo: 'Operador de Estoque / Almoxarife',
    icon: Boxes,
    color: {
      bg: 'bg-blue-500/10',
      text: 'text-blue-500',
      border: 'border-blue-500/30',
      badgeBg: 'bg-blue-50 text-blue-800 border-blue-200',
      iconBg: 'bg-blue-100 text-blue-700',
    },
    modulesIncluded: ['Entradas & Saídas', 'Separação (Picking)', 'Conferência Cega', 'Inventário Físico']
  },
  {
    key: 'EXPEDICAO',
    title: 'Expedição & Logística',
    badge: 'Painel de Logística',
    description: 'Geração de romaneios de carga, despacho por transportadora e rotas de entrega.',
    dashboardName: 'Painel de Logística',
    dashboardRoute: '/logistica/dashboard',
    defaultCargo: 'Encarregado de Expedição / Frotas',
    icon: Truck,
    color: {
      bg: 'bg-purple-500/10',
      text: 'text-purple-500',
      border: 'border-purple-500/30',
      badgeBg: 'bg-purple-50 text-purple-800 border-purple-200',
      iconBg: 'bg-purple-100 text-purple-700',
    },
    modulesIncluded: ['Romaneios de Carga', 'Rotas & Frotas', 'Despacho', 'Transportadoras']
  },
  {
    key: 'GESTOR',
    title: 'Gestão de Suprimentos & Armazém',
    badge: 'Painel de Gestão',
    description: 'Supervisão de múltiplos galpões, compras, previsão de ruptura e relatórios operacionais.',
    dashboardName: 'Painel de Suprimentos',
    dashboardRoute: '/dashboard',
    defaultCargo: 'Gerente de Operações / Suprimentos',
    icon: Shield,
    color: {
      bg: 'bg-indigo-500/10',
      text: 'text-indigo-500',
      border: 'border-indigo-500/30',
      badgeBg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
      iconBg: 'bg-indigo-100 text-indigo-700',
    },
    modulesIncluded: ['Compras & Fornecedores', 'Previsão de Ruptura', 'Saldos & Multi-depósito', 'Auditoria']
  },
  {
    key: 'ADMIN',
    title: 'Administrador da Distribuidora',
    badge: 'Acesso Geral Total',
    description: 'Controle irrestrito da empresa, gerenciamento de equipe, configurações fiscais e relatórios.',
    dashboardName: 'Cockpit & Painel Executivo',
    dashboardRoute: '/dashboard',
    defaultCargo: 'Diretor / Administrador Geral',
    icon: ShieldCheck,
    color: {
      bg: 'bg-orange-500/10',
      text: 'text-[#FF5F15]',
      border: 'border-orange-500/30',
      badgeBg: 'bg-orange-50 text-orange-800 border-orange-200',
      iconBg: 'bg-orange-100 text-[#EA580C]',
    },
    modulesIncluded: ['Acesso Irrestrito', 'Gestão de Usuários', 'Configurações da Empresa', 'Auditoria Global']
  }
];

export default function UsuariosPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [maxUsers, setMaxUsers] = useState(10);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Filtros
  const [search, setSearch] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('TODOS');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('TODOS');

  // Modais
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [createdCredentials, setCreatedCredentials] = useState<{
    nome: string;
    email: string;
    senha: string;
    perfil: UserRole;
    cargo: string;
    dashboardRoute: string;
    dashboardName: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Formulário de Criação
  const [newUserData, setNewUserData] = useState({
    nome: '',
    email: '',
    senha: '',
    cargo: 'Analista Financeiro / Controller',
    perfil: 'FINANCEIRO' as UserRole,
    telefone: '',
  });
  const [showCreatePassword, setShowCreatePassword] = useState(false);

  // Formulário de Edição
  const [editFormData, setEditFormData] = useState({
    nome: '',
    telefone: '',
    cargo: '',
    perfil: 'VENDEDOR' as UserRole,
    status: 'ATIVO' as UserStatus,
    senha: '',
  });
  const [showEditPassword, setShowEditPassword] = useState(false);

  const loadUsers = async () => {
    try {
      const res = await fetch('/api/usuarios');
      if (!res.ok) {
        const err = await res.json();
        setFeedback({ type: 'error', message: err.error || 'Erro ao carregar usuários.' });
        return;
      }
      const data = await res.json();
      setUsers(data.users || []);
      if (data.max_users) setMaxUsers(data.max_users);
    } catch {
      setFeedback({ type: 'error', message: 'Erro de comunicação ao listar usuários.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Gerador de senha segura
  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$';
    let pass = 'Omni@';
    for (let i = 0; i < 4; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pass;
  };

  const handleSelectRole = (roleKey: UserRole) => {
    const roleConfig = DASHBOARD_ROLES.find((r) => r.key === roleKey);
    setNewUserData((prev) => ({
      ...prev,
      perfil: roleKey,
      cargo: roleConfig ? roleConfig.defaultCargo : prev.cargo,
    }));
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    try {
      const res = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUserData),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Erro ao criar usuário.' });
        return;
      }

      const roleCfg = DASHBOARD_ROLES.find((r) => r.key === newUserData.perfil);

      setCreatedCredentials({
        nome: newUserData.nome,
        email: newUserData.email,
        senha: newUserData.senha,
        perfil: newUserData.perfil,
        cargo: newUserData.cargo,
        dashboardRoute: roleCfg ? roleCfg.dashboardRoute : '/dashboard',
        dashboardName: roleCfg ? roleCfg.dashboardName : 'Dashboard',
      });

      setIsCreateOpen(false);
      setNewUserData({
        nome: '',
        email: '',
        senha: '',
        cargo: 'Analista Financeiro / Controller',
        perfil: 'FINANCEIRO',
        telefone: '',
      });
      loadUsers();
    } catch {
      setFeedback({ type: 'error', message: 'Falha ao salvar usuário no servidor.' });
    }
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setFeedback(null);

    try {
      const res = await fetch(`/api/usuarios/${editingUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editFormData),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Erro ao editar usuário.' });
        return;
      }

      setIsEditOpen(false);
      setEditingUser(null);
      setFeedback({ type: 'success', message: 'Usuário atualizado com sucesso.' });
      loadUsers();
    } catch {
      setFeedback({ type: 'error', message: 'Falha ao atualizar dados.' });
    }
  };

  const handleToggleStatus = async (user: UserItem) => {
    const nextStatus = user.status === 'ATIVO' ? 'INATIVO' : 'ATIVO';
    setFeedback(null);

    try {
      const res = await fetch(`/api/usuarios/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Erro ao alterar status.' });
        return;
      }

      setFeedback({
        type: 'success',
        message: `Usuário ${user.nome} foi ${nextStatus === 'ATIVO' ? 'ativado' : 'desativado'}.`,
      });
      loadUsers();
    } catch {
      setFeedback({ type: 'error', message: 'Falha ao alterar status.' });
    }
  };

  const handleDeleteUser = async (user: UserItem) => {
    if (!window.confirm(`Deseja realmente remover o usuário "${user.nome}" (${user.email})?`)) {
      return;
    }

    setFeedback(null);
    try {
      const res = await fetch(`/api/usuarios/${user.id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Erro ao remover usuário.' });
        return;
      }

      setFeedback({ type: 'success', message: `Usuário ${user.nome} removido com sucesso.` });
      loadUsers();
    } catch {
      setFeedback({ type: 'error', message: 'Falha ao excluir usuário.' });
    }
  };

  const openEditModal = (user: UserItem) => {
    setEditingUser(user);
    setEditFormData({
      nome: user.nome,
      telefone: user.telefone || '',
      cargo: user.cargo,
      perfil: user.perfil,
      status: user.status,
      senha: '',
    });
    setIsEditOpen(true);
  };

  const openCreateModal = () => {
    setNewUserData({
      nome: '',
      email: '',
      senha: generateRandomPassword(),
      cargo: 'Analista Financeiro / Controller',
      perfil: 'FINANCEIRO',
      telefone: '',
    });
    setIsCreateOpen(true);
  };

  const copyCredentialsText = () => {
    if (!createdCredentials) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://omnistocck.web.app';
    const text = `📦 Acesso ao OmniStock WMS\n\nOlá, ${createdCredentials.nome}! Sua conta foi criada no sistema da distribuidora:\n• Perfil: ${createdCredentials.perfil} (${createdCredentials.dashboardName})\n• Painel de Acesso: ${origin}${createdCredentials.dashboardRoute}\n• Portal de Login: ${origin}/login\n• E-mail: ${createdCredentials.email}\n• Senha Provisória: ${createdCredentials.senha}\n\nFaça login para começar suas atividades operacionais.`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Filtragem de Usuários
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch = 
        u.nome.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase()) ||
        u.cargo.toLowerCase().includes(search.toLowerCase());

      const matchesRole = 
        selectedRoleFilter === 'TODOS' || u.perfil === selectedRoleFilter;

      const matchesStatus = 
        selectedStatusFilter === 'TODOS' || u.status === selectedStatusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, selectedRoleFilter, selectedStatusFilter]);

  const activeUsersCount = users.filter((u) => u.status === 'ATIVO').length;
  const isNearLimit = activeUsersCount >= maxUsers;

  return (
    <AppLayout requiredPermission="USERS_VIEW">
      <div className="space-y-6 pb-12">
        {/* CABEÇALHO DA PÁGINA */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-orange-100 text-[#EA580C] border border-orange-200">
                Gestão de Equipe & Perfis
              </span>
              <span className="text-xs text-slate-500 font-mono">
                {activeUsersCount} de {maxUsers} usuários ativos
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
              Contas da Distribuidora & Acesso às Dashboards
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl leading-relaxed">
              Crie as contas para seus operadores, compradores, vendedores e equipe financeira. Cada colaborador acessa exclusivamente sua dashboard especializada com segurança RBAC.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={loadUsers}
              disabled={loading}
              className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition active:scale-[0.98] cursor-pointer"
              title="Atualizar lista"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={openCreateModal}
              disabled={isNearLimit}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold text-xs shadow-md shadow-orange-500/20 transition active:scale-[0.98] flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Conta de Colaborador</span>
            </button>
          </div>
        </div>

        {/* FEEDBACK ALERT */}
        {feedback && (
          <div
            className={`p-4 rounded-xl flex items-center justify-between text-xs sm:text-sm border shadow-xs ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : 'bg-rose-50 text-rose-900 border-rose-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* VITRINE DAS 6 DASHBOARDS DO SISTEMA */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
            <div>
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FF5F15]" />
                <span>Dashboards Especializadas & Perfis da Distribuidora</span>
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Ao criar a conta, selecione a dashboard correspondente à área de atuação do colaborador.
              </p>
            </div>
            <span className="text-[11px] font-medium text-slate-500">
              6 Perfis Integrados
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {DASHBOARD_ROLES.map((role) => {
              const RoleIcon = role.icon;
              const countInRole = users.filter((u) => u.perfil === role.key).length;

              return (
                <div
                  key={role.key}
                  className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded-lg ${role.color.iconBg}`}>
                          <RoleIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-xs font-bold text-slate-900 leading-tight">
                            {role.title}
                          </h3>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {role.key}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        {countInRole} {countInRole === 1 ? 'conta' : 'contas'}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 mt-2.5 leading-snug">
                      {role.description}
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {role.modulesIncluded.map((mod, i) => (
                        <span key={i} className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 font-medium">
                          {mod}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Acessa: <strong className="text-slate-800">{role.dashboardName}</strong></span>
                    <Link
                      href={role.dashboardRoute}
                      target="_blank"
                      className="text-[#FF5F15] hover:text-[#EA580C] font-semibold flex items-center gap-0.5 transition"
                      title="Ver preview da dashboard"
                    >
                      <span>Abrir</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* BARRA DE FILTROS & BUSCA */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Buscar colaborador por nome, e-mail ou cargo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF5F15]/20 focus:border-[#FF5F15]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span>Perfil:</span>
              <select
                value={selectedRoleFilter}
                onChange={(e) => setSelectedRoleFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#FF5F15]"
              >
                <option value="TODOS">Todos os Perfis</option>
                {DASHBOARD_ROLES.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>Status:</span>
              <select
                value={selectedStatusFilter}
                onChange={(e) => setSelectedStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#FF5F15]"
              >
                <option value="TODOS">Todos</option>
                <option value="ATIVO">Ativos</option>
                <option value="INATIVO">Inativos</option>
              </select>
            </div>
          </div>
        </div>

        {/* TABELA DE CONTAS DA DISTRIBUIDORA */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Colaborador & Cargo</th>
                  <th className="py-3 px-4">E-mail de Login</th>
                  <th className="py-3 px-4">Perfil & Dashboard de Acesso</th>
                  <th className="py-3 px-4">Telefone</th>
                  <th className="py-3 px-4">Último Acesso</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-400">
                      Nenhum usuário encontrado para os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => {
                    const roleCfg = DASHBOARD_ROLES.find((r) => r.key === user.perfil);
                    const isAtivo = user.status === 'ATIVO';

                    return (
                      <tr key={user.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                              {user.nome.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900">{user.nome}</div>
                              <div className="text-[11px] text-slate-500">{user.cargo}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4 text-slate-700 font-mono text-[11px]">
                          {user.email}
                        </td>

                        <td className="py-3 px-4">
                          <div className="space-y-0.5">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${roleCfg?.color.badgeBg || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                              {roleCfg?.title || user.perfil}
                            </span>
                            <div className="text-[10px] text-slate-400">
                              {roleCfg?.dashboardName}
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4 text-slate-600">
                          {user.telefone || '—'}
                        </td>

                        <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                          {user.ultimo_acesso 
                            ? new Date(user.ultimo_acesso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
                            : 'Nunca acessou'}
                        </td>

                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isAtivo 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${isAtivo ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                            {user.status}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => openEditModal(user)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition"
                              title="Editar colaborador"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleToggleStatus(user)}
                              className={`p-1.5 rounded-lg border transition ${
                                isAtivo
                                  ? 'border-slate-200 hover:bg-rose-50 text-slate-600 hover:text-rose-600'
                                  : 'border-slate-200 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600'
                              }`}
                              title={isAtivo ? 'Desativar acesso' : 'Reativar acesso'}
                            >
                              {isAtivo ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                            </button>

                            <button
                              onClick={() => handleDeleteUser(user)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition"
                              title="Excluir usuário"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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

        {/* MODAL 1: CRIAÇÃO DE NOVA CONTA COM SELEÇÃO DE DASHBOARD */}
        {isCreateOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-8">
              
              <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/70">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#FF5F15]" />
                    Criar Conta de Colaborador
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Escolha a dashboard que o colaborador irá operar e defina as credenciais de acesso.
                  </p>
                </div>
                <button
                  onClick={() => setIsCreateOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="p-5 space-y-4">
                
                {/* 1. SELETOR VISUAL DO PERFIL / DASHBOARD */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                    1. Selecione o Perfil / Dashboard de Acesso <span className="text-[#FF5F15]">*</span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {DASHBOARD_ROLES.map((role) => {
                      const RoleIcon = role.icon;
                      const isSelected = newUserData.perfil === role.key;

                      return (
                        <button
                          key={role.key}
                          type="button"
                          onClick={() => handleSelectRole(role.key)}
                          className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start gap-2.5 ${
                            isSelected
                              ? 'border-[#FF5F15] bg-orange-50/50 shadow-xs ring-1 ring-[#FF5F15]/20'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className={`p-2 rounded-lg shrink-0 ${isSelected ? 'bg-[#FF5F15] text-white' : role.color.iconBg}`}>
                            <RoleIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-xs text-slate-900 block truncate">
                                {role.title}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-500 block mt-0.5">
                              {role.dashboardName}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. DADOS DO COLABORADOR */}
                <div className="pt-2 border-t border-slate-100">
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                    2. Dados do Colaborador
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Nome Completo <span className="text-[#FF5F15]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Amanda Ferreira"
                        value={newUserData.nome}
                        onChange={(e) => setNewUserData({ ...newUserData, nome: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#FF5F15]/20 focus:border-[#FF5F15] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        E-mail de Acesso <span className="text-[#FF5F15]">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="amanda@distribuidora.com.br"
                        value={newUserData.email}
                        onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#FF5F15]/20 focus:border-[#FF5F15] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Cargo na Distribuidora
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Analista Financeiro"
                        value={newUserData.cargo}
                        onChange={(e) => setNewUserData({ ...newUserData, cargo: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#FF5F15]/20 focus:border-[#FF5F15] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Telefone / WhatsApp Comercial
                      </label>
                      <input
                        type="text"
                        placeholder="(11) 98888-7777"
                        value={newUserData.telefone}
                        onChange={(e) => setNewUserData({ ...newUserData, telefone: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#FF5F15]/20 focus:border-[#FF5F15] outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-semibold text-slate-700">
                          Senha Inicial de Acesso <span className="text-[#FF5F15]">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setNewUserData({ ...newUserData, senha: generateRandomPassword() })}
                          className="text-[11px] text-[#FF5F15] hover:text-[#EA580C] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Key className="w-3 h-3" />
                          <span>Gerar Senha Segura</span>
                        </button>
                      </div>

                      <div className="relative">
                        <input
                          type={showCreatePassword ? 'text' : 'password'}
                          required
                          placeholder="Mínimo 6 caracteres"
                          value={newUserData.senha}
                          onChange={(e) => setNewUserData({ ...newUserData, senha: e.target.value })}
                          className="w-full p-2.5 pr-10 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-[#FF5F15]/20 focus:border-[#FF5F15] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCreatePassword(!showCreatePassword)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                        >
                          {showCreatePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold text-xs shadow-md shadow-orange-500/20 transition active:scale-[0.98] cursor-pointer"
                  >
                    Criar Conta & Liberar Acesso
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: CREDENCIAIS CRIADAS (CARTÃO DE BOAS-VINDAS PRONTO PARA ENVIAR) */}
        {createdCredentials && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">
                  Conta Criada com Sucesso!
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  O colaborador <strong>{createdCredentials.nome}</strong> agora tem acesso à sua dashboard especializada. Envie as credenciais abaixo para primeiro login:
                </p>

                <div className="p-4 rounded-xl bg-slate-900 text-slate-100 text-left font-mono text-xs space-y-1.5 border border-slate-800 shadow-inner">
                  <div className="flex items-center justify-between text-slate-400 text-[10px] pb-1 border-b border-slate-800">
                    <span>OMNISTOCK WMS • CREDENCIAIS DE ACESSO</span>
                    <span className="text-[#FF7A38]">{createdCredentials.perfil}</span>
                  </div>
                  <div><span className="text-slate-400">Nome:</span> {createdCredentials.nome}</div>
                  <div><span className="text-slate-400">Cargo:</span> {createdCredentials.cargo}</div>
                  <div><span className="text-slate-400">E-mail:</span> {createdCredentials.email}</div>
                  <div><span className="text-slate-400">Senha:</span> {createdCredentials.senha}</div>
                  <div><span className="text-slate-400">Dashboard:</span> {createdCredentials.dashboardName} ({createdCredentials.dashboardRoute})</div>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                  <button
                    onClick={copyCredentialsText}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#FF5F15] hover:bg-[#EA580C] text-white font-bold text-xs flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer shadow-md shadow-orange-500/20"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-200" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copiado para Área de Transferência!' : 'Copiar Dados de Acesso (WhatsApp/Email)'}</span>
                  </button>

                  <button
                    onClick={() => setCreatedCredentials(null)}
                    className="py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
                  >
                    Concluir
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 3: EDIÇÃO DE COLABORADOR */}
        {isEditOpen && editingUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/70">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    Editar Colaborador
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{editingUser.email}</p>
                </div>
                <button
                  onClick={() => setIsEditOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleEditUser} className="p-5 space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nome Completo</label>
                  <input
                    type="text"
                    required
                    value={editFormData.nome}
                    onChange={(e) => setEditFormData({ ...editFormData, nome: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:border-[#FF5F15] outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Perfil / Dashboard</label>
                    <select
                      value={editFormData.perfil}
                      onChange={(e) => setEditFormData({ ...editFormData, perfil: e.target.value as UserRole })}
                      className="w-full p-2.5 border border-slate-300 rounded-xl focus:border-[#FF5F15] outline-none"
                    >
                      {DASHBOARD_ROLES.map((r) => (
                        <option key={r.key} value={r.key}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Status da Conta</label>
                    <select
                      value={editFormData.status}
                      onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as UserStatus })}
                      className="w-full p-2.5 border border-slate-300 rounded-xl focus:border-[#FF5F15] outline-none"
                    >
                      <option value="ATIVO">Ativo</option>
                      <option value="INATIVO">Inativo</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Cargo</label>
                    <input
                      type="text"
                      value={editFormData.cargo}
                      onChange={(e) => setEditFormData({ ...editFormData, cargo: e.target.value })}
                      className="w-full p-2.5 border border-slate-300 rounded-xl focus:border-[#FF5F15] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Telefone</label>
                    <input
                      type="text"
                      value={editFormData.telefone}
                      onChange={(e) => setEditFormData({ ...editFormData, telefone: e.target.value })}
                      className="w-full p-2.5 border border-slate-300 rounded-xl focus:border-[#FF5F15] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Redefinir Senha (deixe em branco para manter a atual)
                  </label>
                  <div className="relative">
                    <input
                      type={showEditPassword ? 'text' : 'password'}
                      placeholder="Nova senha (opcional)"
                      value={editFormData.senha}
                      onChange={(e) => setEditFormData({ ...editFormData, senha: e.target.value })}
                      className="w-full p-2.5 pr-10 border border-slate-300 rounded-xl font-mono focus:border-[#FF5F15] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEditPassword(!showEditPassword)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                    >
                      {showEditPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsEditOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#FF5F15] hover:bg-[#EA580C] text-white font-bold transition active:scale-[0.98] cursor-pointer"
                  >
                    Salvar Alterações
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </AppLayout>
  );
}
