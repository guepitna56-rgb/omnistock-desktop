'use client';

import React, { useState, useEffect, createContext, useContext } from 'react';
import Link from 'next/link';
import { DesktopUpdateBanner } from '@/components/desktop/DesktopUpdateBanner';
import { usePathname, useRouter } from 'next/navigation';
import { 
  Boxes, 
  LayoutDashboard, 
  Tags, 
  Building2, 
  Users, 
  Settings, 
  LogOut, 
  Shield, 
  RefreshCw,
  Menu,
  X,
  Package,
  FolderTree,
  AlertTriangle,
  Warehouse,
  ArrowDownCircle,
  ArrowUpCircle,
  SlidersHorizontal,
  ArrowLeftRight,
  History,
  ClipboardCheck,
  Bell,
  FileSpreadsheet,
  FileText,
  Truck,
  ShoppingCart,
  PackageCheck,
  ShoppingBag,
  PlusCircle,
  UserCheck,
  TrendingUp,
  ListChecks,
  CheckCircle2,
  Activity,
  Navigation,
  DollarSign,
  Wallet,
  CreditCard,
  Receipt,
  PieChart,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Percent,
  Crown,
  Lock,
  Tag,
  ExternalLink,
  Info,
  AlertOctagon,
  ShieldAlert,
  Smartphone,
  Calendar,
  Globe,
  ShieldCheck,
  MapPin,
  TrendingDown,
  Clock,
  Zap,
  ArrowLeft,
  ArrowRight,
  Home,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  PanelLeft
} from 'lucide-react';
import { Permission, RoleType, SaaSModuleKey, SubscriptionStatus, SaaSBroadcastBanner } from '@/lib/db/types';
import { canonicalizePermission } from '@/lib/auth/permissions';
import { ModuleGate } from '@/components/common/ModuleGate';
import { OmniStockLogo } from '@/components/common/OmniStockLogo';
import { QuickOperationModal } from '@/components/estoque/QuickOperationModal';

export interface AuthUser {
  id: string;
  nome: string;
  name: string; // alias para compatibilidade
  email: string;
  cargo?: string;
  perfil: RoleType;
  role: RoleType; // alias para compatibilidade
  organization_id: string;
  is_super_admin: boolean;
  status?: string;
  ultimo_acesso?: string;
}

export interface AuthOrganization {
  id: string;
  razao_social: string;
  nome_fantasia: string;
  cnpj: string;
  cidade?: string;
  estado?: string;
  plan_id?: string;
  subscription_status?: SubscriptionStatus;
  modules?: SaaSModuleKey[];
  max_users?: number;
  max_warehouses?: number;
  max_products?: number;
}

export interface AuthContextType {
  authenticated: boolean;
  user: AuthUser | null;
  organization: AuthOrganization | null;
  permissions: string[];
  modules: SaaSModuleKey[];
  subscription_status: SubscriptionStatus;
  trial?: { is_trial: boolean; ends_at: string; days_left: number } | null;
  loading: boolean;
  sidebarCollapsed: boolean;
  toggleSidebarCollapse: () => void;
  hasPermission: (permission: Permission | string) => boolean;
  hasModule: (module: SaaSModuleKey) => boolean;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  authenticated: false,
  user: null,
  organization: null,
  permissions: [],
  modules: [],
  subscription_status: 'ATIVO',
  trial: null,
  loading: true,
  sidebarCollapsed: false,
  toggleSidebarCollapse: () => {},
  hasPermission: () => false,
  hasModule: () => false,
  logout: async () => {},
  reload: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [organization, setOrganization] = useState<AuthOrganization | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [modules, setModules] = useState<SaaSModuleKey[]>([]);
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus>('ATIVO');
  const [trialInfo, setTrialInfo] = useState<{ is_trial: boolean; ends_at: string; days_left: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Carrega preferência de barra lateral retrátil do localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('omnistock_sidebar_collapsed');
      if (saved !== null) {
        setSidebarCollapsed(saved === 'true');
      }
    }
  }, []);

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('omnistock_sidebar_collapsed', String(next));
      }
      return next;
    });
  };

  // Atalho de teclado universal (Ctrl+B ou Cmd+B) para alternar a barra lateral
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || (e.target as HTMLElement)?.isContentEditable) {
          return;
        }
        e.preventDefault();
        toggleSidebarCollapse();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const fetchAuth = async (retries = 2): Promise<void> => {
    try {
      const res = await fetch('/api/auth/me');
      if (!res.ok) {
        if (retries > 0 && res.status !== 401) {
          await new Promise((r) => setTimeout(r, 600));
          return fetchAuth(retries - 1);
        }
        setUser(null);
        setOrganization(null);
        setPermissions([]);
        setModules([]);
        return;
      }
      const data = await res.json();
      if (!data.authenticated || !data.user) {
        setUser(null);
        setOrganization(null);
        setPermissions([]);
        setModules([]);
        return;
      }

      const formattedUser: AuthUser = {
        id: data.user.id,
        nome: data.user.nome,
        name: data.user.nome,
        email: data.user.email,
        cargo: data.user.cargo,
        perfil: data.user.perfil,
        role: data.user.perfil,
        organization_id: data.user.organization_id || data.organization?.id,
        is_super_admin: Boolean(data.user.is_super_admin || data.user.perfil === 'SUPER_ADMIN'),
        status: data.user.status,
        ultimo_acesso: data.user.ultimo_acesso,
      };

      setUser(formattedUser);
      setOrganization(data.organization);
      setPermissions(data.permissions || []);
      setModules(data.modules || data.organization?.modules || []);
      setSubscriptionStatus(data.subscription_status || data.organization?.subscription_status || 'ATIVO');
      setTrialInfo(data.trial || null);
    } catch {
      setUser(null);
      setOrganization(null);
      setPermissions([]);
      setModules([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuth();
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // continua redirecionamento
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('omnistock_demo_mode');
      window.location.href = '/login';
    }
  };

  const hasPermission = (permission: Permission | string): boolean => {
    if (!user) return false;
    // Super Admin e Administrador Geral da Distribuidora têm acesso irrestrito
    if (
      user.is_super_admin || 
      user.perfil === 'SUPER_ADMIN' || 
      user.role === 'SUPER_ADMIN' || 
      user.perfil === 'ADMIN' || 
      user.role === 'ADMIN'
    ) {
      return true;
    }
    const canonical = canonicalizePermission(permission);
    return permissions.includes(canonical) || permissions.includes(permission as any);
  };

  const hasModule = (moduleKey: SaaSModuleKey): boolean => {
    if (!user) return false;
    // Super Admin tem todos os módulos liberados
    if (user.is_super_admin || user.perfil === 'SUPER_ADMIN') return true;
    // Período de Avaliação (Trial de 14 dias): todos os módulos 100% liberados
    if (subscriptionStatus === 'TRIAL') return true;
    return modules.includes(moduleKey);
  };

  return (
    <AuthContext.Provider
      value={{
        authenticated: !!user,
        user,
        organization,
        permissions,
        modules,
        subscription_status: subscriptionStatus,
        trial: trialInfo,
        loading,
        sidebarCollapsed,
        toggleSidebarCollapse,
        hasPermission,
        hasModule,
        logout: handleLogout,
        reload: fetchAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export interface AppLayoutProps {
  children: React.ReactNode;
  requiredPermission?: Permission | string;
  requiredModule?: SaaSModuleKey;
}

interface NavItem {
  label: string;
  href: string;
  icon: any;
  permission?: Permission | string;
  module?: SaaSModuleKey;
}

interface NavSection {
  title: string;
  module?: SaaSModuleKey;
  items: NavItem[];
}

export function AppLayout({ children, requiredPermission, requiredModule }: AppLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const {
    authenticated,
    user,
    organization,
    permissions,
    modules,
    subscription_status: subscriptionStatus,
    trial: trialInfo,
    loading,
    sidebarCollapsed,
    toggleSidebarCollapse,
    hasPermission,
    hasModule,
    logout: handleLogout,
    reload: fetchAuth,
  } = auth;

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Estados de Suporte Master (Impersonação)
  const [isImpersonating, setIsImpersonating] = useState(false);
  const [endingImpersonation, setEndingImpersonation] = useState(false);

  // Estados de Comunicados Globais
  const [activeBroadcasts, setActiveBroadcasts] = useState<SaaSBroadcastBanner[]>([]);

  // Modal de Operação Expressa (3 Cliques) Universal
  const [quickOpModalOpen, setQuickOpModalOpen] = useState(false);

  const fetchAuxiliaryData = async () => {
    try {
      // 1. Verifica status de impersonação
      const impRes = await fetch('/api/saas/impersonate');
      if (impRes.ok) {
        const impData = await impRes.json();
        if (impData.success && (impData.impersonating || impData.info?.is_impersonating)) {
          setIsImpersonating(true);
        }
      }
    } catch {
      // silencioso
    }

    try {
      // 2. Carrega comunicados ativos não dispensados
      const broadRes = await fetch('/api/broadcasts/active');
      if (broadRes.ok) {
        const broadData = await broadRes.json();
        if (broadData.success && Array.isArray(broadData.broadcasts)) {
          const visible = broadData.broadcasts.filter((b: SaaSBroadcastBanner) => {
            if (typeof window !== 'undefined') {
              return !localStorage.getItem(`dismissed_broadcast_${b.id}`);
            }
            return true;
          });
          setActiveBroadcasts(visible);
        }
      }
    } catch {
      // silencioso
    }
  };

  useEffect(() => {
    if (authenticated) {
      fetchAuxiliaryData();
    }
  }, [authenticated]);

  useEffect(() => {
    if (!loading && !authenticated) {
      router.replace('/login');
    }
  }, [loading, authenticated, router]);

  // Super Admin sem suporte master ativo não deve navegar no portal operacional da distribuidora
  useEffect(() => {
    if (!loading && authenticated && user?.is_super_admin && !isImpersonating) {
      window.location.href = '/admin';
    }
  }, [loading, authenticated, user, isImpersonating]);

  const handleStopImpersonation = async () => {
    setEndingImpersonation(true);
    try {
      const res = await fetch('/api/saas/impersonate', { method: 'DELETE' });
      const data = await res.json();
      if (data.redirect_url) {
        window.location.href = data.redirect_url;
      } else {
        window.location.href = '/admin';
      }
    } catch {
      window.location.href = '/admin';
    }
  };

  const handleDismissBroadcast = (id: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(`dismissed_broadcast_${id}`, 'true');
    }
    setActiveBroadcasts((prev) => prev.filter((b) => b.id !== id));
  };

  const isDemoAccount = Boolean(
    user?.email?.endsWith('@distribuidora.com.br') ||
    organization?.cnpj === '00.000.000/0001-91' ||
    (typeof window !== 'undefined' && localStorage.getItem('omnistock_demo_mode') === 'true')
  );

  const handleExitToLanding = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // continua
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('omnistock_demo_mode');
    }
    window.location.href = '/';
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-slate-600 font-medium text-sm">Carregando ambiente da distribuidora...</span>
        </div>
      </div>
    );
  }

  // Super Admin sem suporte master ativo pertence exclusivamente ao console SaaS
  if (user.is_super_admin && !isImpersonating) {
    return (
      <div className="min-h-screen bg-[#081320] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-white">
          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-slate-300 font-medium text-sm">Redirecionando para o Console Global Super Admin SaaS...</span>
        </div>
      </div>
    );
  }

  // Se a rota exige permissão e o usuário não possui
  const isUnauthorized = requiredPermission && !hasPermission(requiredPermission);

  // Se a página exige um módulo específico e o usuário/tenant não o contratou
  const isModuleLocked = requiredModule && !hasModule(requiredModule);

  const navigationSections: NavSection[] = [
    {
      title: 'Visão Geral & Indicadores',
      items: [
        {
          label: 'Dashboard',
          href: '/dashboard',
          icon: LayoutDashboard,
          permission: 'DASHBOARD_VIEW',
        },
        {
          label: 'Acuracidade & Auditoria',
          href: '/cockpit',
          icon: ShieldCheck,
          permission: 'STOCK_VIEW',
        },
        {
          label: 'Alertas de Estoque',
          href: '/alertas',
          icon: Bell,
          permission: 'STOCK_VIEW',
          module: 'estoque',
        },
      ],
    },
    {
      title: 'Estoque & Armazenagem',
      module: 'estoque',
      items: [
        {
          label: 'Consulta de Estoque',
          href: '/estoque',
          icon: Boxes,
          permission: 'STOCK_VIEW',
          module: 'estoque',
        },
        {
          label: 'Entradas & Recebimento',
          href: '/estoque/entrada',
          icon: ArrowDownCircle,
          permission: 'STOCK_ENTRY',
          module: 'estoque',
        },
        {
          label: 'Saídas & Despacho',
          href: '/estoque/saida',
          icon: ArrowUpCircle,
          permission: 'STOCK_EXIT',
          module: 'estoque',
        },
        {
          label: 'Endereçamento & Posições',
          href: '/estoque/localizacao',
          icon: MapPin,
          permission: 'STOCK_VIEW',
          module: 'estoque',
        },
        {
          label: 'Ajustes de Saldo',
          href: '/estoque/ajustes',
          icon: SlidersHorizontal,
          permission: 'STOCK_ADJUST',
          module: 'estoque',
        },
        {
          label: 'Transferências',
          href: '/estoque/transferencias',
          icon: ArrowLeftRight,
          permission: 'STOCK_TRANSFER',
          module: 'estoque',
        },
        {
          label: 'Inventário Físico',
          href: '/inventario',
          icon: ClipboardCheck,
          permission: 'INVENTORY_VIEW',
          module: 'estoque',
        },
        {
          label: 'Lotes & Validades (FEFO)',
          href: '/estoque/lotes',
          icon: Calendar,
          permission: 'STOCK_VIEW',
          module: 'estoque',
        },
        {
          label: 'Histórico de Movimentações',
          href: '/estoque/historico',
          icon: History,
          permission: 'STOCK_HISTORY_VIEW',
          module: 'estoque',
        },
      ],
    },
    {
      title: 'Vendas & Comercial',
      module: 'vendas',
      items: [
        {
          label: 'Pedidos de Venda',
          href: '/vendas',
          icon: ShoppingBag,
          permission: 'SALES_VIEW',
          module: 'vendas',
        },
        {
          label: 'Novo Pedido',
          href: '/vendas/novo',
          icon: PlusCircle,
          permission: 'SALES_CREATE',
          module: 'vendas',
        },
        {
          label: 'Clientes',
          href: '/clientes',
          icon: Users,
          permission: 'CUSTOMERS_VIEW',
          module: 'vendas',
        },
        {
          label: 'Vendedores',
          href: '/vendedores',
          icon: UserCheck,
          permission: 'SELLERS_VIEW',
          module: 'vendas',
        },
      ],
    },
    {
      title: 'Operações de Armazém (WMS)',
      module: 'wms',
      items: [
        {
          label: 'Fila de Separação (Picking)',
          href: '/separacao',
          icon: ListChecks,
          permission: 'PICKING_VIEW',
          module: 'wms',
        },
        {
          label: 'Conferência Cega',
          href: '/conferencia',
          icon: CheckCircle2,
          permission: 'CHECKING_VIEW',
          module: 'wms',
        },
        {
          label: 'Expedição & Despacho',
          href: '/expedicao',
          icon: Truck,
          permission: 'SHIPPING_VIEW',
          module: 'wms',
        },
        {
          label: 'Painel Operacional WMS',
          href: '/operacao/dashboard',
          icon: Activity,
          permission: 'OPERATION_HISTORY_VIEW',
          module: 'wms',
        },
      ],
    },
    {
      title: 'Logística & Entregas',
      module: 'logistica',
      items: [
        {
          label: 'Romaneios de Carga',
          href: '/romaneios',
          icon: FileSpreadsheet,
          permission: 'MANIFESTS_VIEW',
          module: 'logistica',
        },
        {
          label: 'Rotas de Entrega',
          href: '/rotas',
          icon: Truck,
          permission: 'ROUTES_VIEW',
          module: 'logistica',
        },
        {
          label: 'Painel Logístico',
          href: '/logistica/dashboard',
          icon: Activity,
          permission: 'DELIVERIES_VIEW',
          module: 'logistica',
        },
        {
          label: 'Motoristas',
          href: '/motoristas',
          icon: UserCheck,
          permission: 'DRIVERS_VIEW',
          module: 'logistica',
        },
        {
          label: 'Veículos',
          href: '/veiculos',
          icon: Truck,
          permission: 'VEHICLES_VIEW',
          module: 'logistica',
        },
        {
          label: 'Transportadoras',
          href: '/transportadoras',
          icon: Building2,
          permission: 'CARRIERS_VIEW',
          module: 'logistica',
        },
      ],
    },
    {
      title: 'Compras & Suprimentos',
      module: 'compras',
      items: [
        {
          label: 'Pedidos de Compra',
          href: '/compras',
          icon: ShoppingCart,
          permission: 'PURCHASES_VIEW',
          module: 'compras',
        },
        {
          label: 'Recebimento de Mercadorias',
          href: '/recebimento',
          icon: PackageCheck,
          permission: 'RECEIPTS_VIEW',
          module: 'compras',
        },
        {
          label: 'Fornecedores',
          href: '/fornecedores',
          icon: Truck,
          permission: 'SUPPLIERS_VIEW',
          module: 'compras',
        },
      ],
    },
    {
      title: 'Financeiro & Faturamento',
      module: 'financeiro',
      items: [
        {
          label: 'Painel Financeiro',
          href: '/financeiro/dashboard',
          icon: LayoutDashboard,
          permission: 'FINANCE_VIEW',
          module: 'financeiro',
        },
        {
          label: 'Contas a Receber',
          href: '/financeiro/receber',
          icon: ArrowDownRight,
          permission: 'FINANCE_VIEW',
          module: 'financeiro',
        },
        {
          label: 'Contas a Pagar',
          href: '/financeiro/pagar',
          icon: ArrowUpRight,
          permission: 'FINANCE_VIEW',
          module: 'financeiro',
        },
        {
          label: 'Fluxo de Caixa',
          href: '/financeiro/fluxo-caixa',
          icon: Wallet,
          permission: 'FINANCE_VIEW',
          module: 'financeiro',
        },
        {
          label: 'Despesas Operacionais',
          href: '/financeiro/despesas',
          icon: Receipt,
          permission: 'FINANCE_VIEW',
          module: 'financeiro',
        },
      ],
    },
    {
      title: 'Estrutura & Cadastros',
      module: 'cadastros',
      items: [
        {
          label: 'Catálogo de Produtos',
          href: '/produtos',
          icon: Package,
          permission: 'PRODUCTS_VIEW',
          module: 'cadastros',
        },
        {
          label: 'Depósitos & Armazéns',
          href: '/depositos',
          icon: Warehouse,
          permission: 'WAREHOUSE_VIEW',
          module: 'estoque',
        },
        {
          label: 'Categorias',
          href: '/categorias',
          icon: FolderTree,
          permission: 'CATEGORIES_VIEW',
          module: 'cadastros',
        },
      ],
    },
    {
      title: 'Relatórios Operacionais',
      module: 'relatorios',
      items: [
        {
          label: 'Relatório de Estoque',
          href: '/relatorios/estoque',
          icon: FileSpreadsheet,
          permission: 'STOCK_VIEW',
          module: 'relatorios',
        },
        {
          label: 'Relatório de Movimentações',
          href: '/relatorios/movimentacoes',
          icon: FileText,
          permission: 'STOCK_HISTORY_VIEW',
          module: 'relatorios',
        },
        {
          label: 'Relatório de Vendas',
          href: '/relatorios/vendas',
          icon: TrendingUp,
          permission: 'SALES_VIEW',
          module: 'relatorios',
        },
        {
          label: 'Curva ABC & Giro',
          href: '/relatorios/curva-abc',
          icon: BarChart3,
          permission: 'REPORTS_VIEW',
          module: 'relatorios',
        },
      ],
    },
    {
      title: 'Administração & Equipe',
      items: [
        {
          label: 'Minha Empresa',
          href: '/empresa',
          icon: Building2,
          permission: 'COMPANY_VIEW',
        },
        {
          label: 'Usuários & Perfis',
          href: '/usuarios',
          icon: Users,
          permission: 'USERS_VIEW',
        },
        {
          label: 'Configurações',
          href: '/configuracoes',
          icon: Settings,
          permission: 'COMPANY_VIEW',
        },
      ],
    },
  ];

  return (
    <AuthContext.Provider value={auth}>
      <div className="min-h-screen bg-slate-50 flex">
        {/* Mobile Backdrop */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden"
          />
        )}

        {/* Sidebar Retrátil / Collapsible */}
        <aside
          className={`fixed lg:sticky top-0 h-screen z-50 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 transition-all duration-300 ease-in-out ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          } ${
            sidebarCollapsed ? 'w-64 lg:w-[72px]' : 'w-64'
          }`}
        >
          {/* Top da Sidebar */}
          {!sidebarCollapsed ? (
            <div className="p-4 border-b border-slate-800 bg-slate-950/40 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <Link href="/dashboard" className="flex items-center gap-2">
                  <OmniStockLogo variant="full" theme="dark" size="sm" />
                </Link>
                <div className="flex items-center gap-1">
                  <button
                    onClick={toggleSidebarCollapse}
                    title="Recolher menu lateral (Ctrl+B)"
                    className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="lg:hidden text-slate-400 hover:text-white p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Distribuidora Ativa */}
              <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between shadow-xs">
                <div className="overflow-hidden">
                  <span className="font-bold text-slate-100 text-xs block leading-tight truncate">
                    {organization?.nome_fantasia || organization?.razao_social || 'Distribuidora'}
                  </span>
                  <span className="text-[10px] text-[#FF7A38] font-bold uppercase tracking-wider block mt-0.5">
                    Plano {organization?.plan_id ? organization.plan_id.toUpperCase() : 'ATIVO'}
                  </span>
                </div>
                {subscriptionStatus === 'TRIAL' && (
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono font-bold shrink-0">
                    {trialInfo?.days_left !== undefined ? `${trialInfo.days_left}d rest.` : 'Trial'}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="p-3 border-b border-slate-800 bg-slate-950/40 flex flex-col items-center gap-2.5">
              <div className="w-full flex items-center justify-between lg:justify-center">
                <Link href="/dashboard" className="p-1 hover:scale-105 transition" title="OmniStock Dashboard">
                  <OmniStockLogo variant="icon" theme="dark" size="sm" />
                </Link>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="lg:hidden text-slate-400 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <button
                onClick={toggleSidebarCollapse}
                title="Expandir menu lateral (Ctrl+B)"
                className="hidden lg:flex items-center justify-center w-8 h-8 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 text-[#FF7A38]" />
              </button>

              {/* Distribuidora Compacta */}
              <div
                className="w-10 h-10 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-center shadow-xs cursor-pointer group relative"
              >
                <Building2 className="w-4 h-4 text-[#FF7A38]" />
                <div className="absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-slate-950 text-white text-xs font-semibold shadow-xl border border-slate-800 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                  <div className="font-bold">{organization?.nome_fantasia || organization?.razao_social || 'Distribuidora'}</div>
                  <div className="text-[10px] text-orange-400">Plano {organization?.plan_id ? organization.plan_id.toUpperCase() : 'ATIVO'}</div>
                </div>
              </div>
            </div>
          )}

          {/* Botão de Retorno Rápido ao Admin SaaS na Sidebar (apenas quando em Suporte Master) */}
          {user?.is_super_admin && isImpersonating && (
            !sidebarCollapsed ? (
              <div className="p-3 bg-gradient-to-r from-indigo-950/80 to-violet-950/80 border-b border-indigo-800/40">
                <Link
                  href="/admin"
                  className="flex items-center justify-between p-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-200 transition group"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                      <Crown className="w-3.5 h-3.5 text-amber-300" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-white block leading-tight group-hover:text-indigo-200">
                        Super Admin SaaS
                      </span>
                      <span className="text-[10px] text-indigo-300">
                        Painel Global Multi-Tenant
                      </span>
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-indigo-400 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            ) : (
              <div className="p-2 bg-gradient-to-r from-indigo-950/80 to-violet-950/80 border-b border-indigo-800/40 flex justify-center">
                <Link
                  href="/admin"
                  title="Super Admin SaaS — Painel Global Multi-Tenant"
                  className="w-10 h-10 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-white flex items-center justify-center transition group relative shadow-xs"
                >
                  <Crown className="w-4 h-4 text-amber-300 group-hover:scale-110 transition-transform" />
                  <div className="absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-slate-950 text-white text-xs font-semibold shadow-xl border border-slate-800 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                    Super Admin SaaS
                  </div>
                </Link>
              </div>
            )
          )}

          {/* Navegação */}
          <nav className={`flex-1 min-h-0 py-3 space-y-4 overflow-y-auto custom-scrollbar ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
            {navigationSections.map((section, idx) => {
              // Verifica se a seção inteira pertence a um módulo contratado
              const isSectionModuleEnabled = section.module ? hasModule(section.module) : true;

              // Filtra itens com base nas permissões de usuário
              const permittedItems = section.items.filter(
                (item) => !item.permission || hasPermission(item.permission)
              );

              if (permittedItems.length === 0) return null;

              if (sidebarCollapsed) {
                return (
                  <div key={idx} className="space-y-1.5">
                    {idx > 0 && <div className="my-2 border-t border-slate-800/80 mx-2" />}
                    <div className="space-y-1">
                      {permittedItems.map((item) => {
                        const isActive = pathname === item.href;
                        const Icon = item.icon;
                        const itemModuleEnabled = item.module ? hasModule(item.module) : isSectionModuleEnabled;

                        if (!itemModuleEnabled) {
                          return (
                            <div key={item.href} className="relative group flex justify-center">
                              <Link
                                href={item.href}
                                onClick={() => setSidebarOpen(false)}
                                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-400 hover:bg-slate-800/40 transition opacity-70"
                              >
                                <Icon className="w-5 h-5 shrink-0" />
                              </Link>
                              <div className="absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-slate-950 text-white text-xs font-semibold shadow-xl border border-slate-800 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity z-50 flex items-center gap-2">
                                <span>{item.label}</span>
                                <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.2 rounded bg-slate-900 text-amber-400 border border-amber-500/20">
                                  <Lock className="w-2.5 h-2.5" />
                                  <span>Upgrade</span>
                                </span>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div key={item.href} className="relative group flex justify-center">
                            <Link
                              href={item.href}
                              onClick={() => setSidebarOpen(false)}
                              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                                isActive
                                  ? 'bg-gradient-to-r from-[#FF5F15] to-[#EA580C] text-white shadow-md shadow-orange-950/30'
                                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                              }`}
                            >
                              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-[#FF7A38]'}`} />
                            </Link>
                            <div className="absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-slate-950 text-white text-xs font-semibold shadow-xl border border-slate-800 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity z-50 flex items-center gap-2">
                              <span>{item.label}</span>
                              {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FF5F15]" />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              return (
                <div key={idx} className="space-y-1">
                  <div className="px-3 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {section.title}
                    </span>
                    {section.module && !isSectionModuleEnabled && (
                      <span className="flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.2 rounded bg-indigo-950 text-indigo-400 border border-indigo-800/60 uppercase">
                        <Lock className="w-2.5 h-2.5" />
                        Upgrade
                      </span>
                    )}
                  </div>

                  <div className="pt-1 space-y-1">
                    {permittedItems.map((item) => {
                      const isActive = pathname === item.href;
                      const Icon = item.icon;
                      const itemModuleEnabled = item.module ? hasModule(item.module) : isSectionModuleEnabled;

                      if (!itemModuleEnabled) {
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setSidebarOpen(false)}
                            title={`Módulo ${item.module} não incluso no plano atual`}
                            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-300 hover:bg-slate-800/40 transition group opacity-75"
                          >
                            <div className="flex items-center gap-2.5 truncate">
                              <Icon className="w-4 h-4 text-slate-600 group-hover:text-slate-500 shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </div>
                            <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-slate-950 text-amber-400 border border-amber-500/20 group-hover:border-amber-500/40 shrink-0">
                              <Lock className="w-2.5 h-2.5" />
                              <span className="hidden sm:inline">Upgrade</span>
                            </span>
                          </Link>
                        );
                      }

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setSidebarOpen(false)}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                            isActive
                              ? 'bg-gradient-to-r from-[#FF5F15] to-[#EA580C] text-white font-bold shadow-md shadow-orange-950/20'
                              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-[#FF7A38]'}`} />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>

          {/* Rodapé da Sidebar */}
          {!sidebarCollapsed ? (
            <div className="p-3 border-t border-slate-800 bg-slate-950/40 space-y-2">
              <div className="flex items-center justify-between">
                <div className="overflow-hidden max-w-[170px]">
                  <span className="text-xs font-bold text-white block truncate">
                    {user?.nome || user?.name}
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold bg-slate-800 text-blue-400 border border-slate-700">
                      {user?.perfil || user?.role}
                    </span>
                    <span className="text-[11px] text-slate-400 truncate">{user?.email}</span>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  title="Sair do sistema"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={toggleSidebarCollapse}
                title="Recolher barra lateral (Ctrl+B)"
                className="hidden lg:flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-800/80 text-[11px] text-slate-400 hover:text-slate-200 transition cursor-pointer"
              >
                <span className="flex items-center gap-1.5 font-medium">
                  <PanelLeftClose className="w-3.5 h-3.5 text-slate-400" />
                  <span>Recolher Menu</span>
                </span>
                <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700">
                  Ctrl+B
                </span>
              </button>
            </div>
          ) : (
            <div className="p-2.5 border-t border-slate-800 bg-slate-950/40 flex flex-col items-center gap-2">
              <div
                className="relative group w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-white shadow-xs cursor-pointer"
                title={`${user?.nome || user?.name} (${user?.perfil || user?.role})`}
              >
                <span>{(user?.nome || user?.name || 'U').charAt(0).toUpperCase()}</span>
                <div className="absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-slate-950 text-white text-xs font-semibold shadow-xl border border-slate-800 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                  <div className="font-bold">{user?.nome || user?.name}</div>
                  <div className="text-[10px] text-blue-400">{user?.perfil || user?.role}</div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                title="Sair do sistema"
                className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>

              <button
                onClick={toggleSidebarCollapse}
                title="Expandir barra lateral (Ctrl+B)"
                className="hidden lg:flex p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer mt-1"
              >
                <PanelLeftOpen className="w-4 h-4 text-[#FF7A38]" />
              </button>
            </div>
          )}
        </aside>

        {/* Conteúdo Principal */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Barra Fixa de Impersonação / Suporte Master */}
          {isImpersonating && (
            <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 px-4 py-2.5 font-bold shadow-lg z-50 sticky top-0 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs border-b border-amber-600/30">
              <div className="flex items-center gap-2 text-center sm:text-left">
                <AlertTriangle className="w-4 h-4 text-slate-950 shrink-0" />
                <span>
                  <strong>[MODO SUPORTE MASTER ATIVO]</strong> Conectado no ambiente da distribuidora{' '}
                  <span className="underline font-black">{organization?.nome_fantasia || organization?.razao_social || 'Distribuidora'}</span>. Todas as ações são auditadas.
                </span>
              </div>
              <button
                onClick={handleStopImpersonation}
                disabled={endingImpersonation}
                className="px-3.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-amber-300 hover:text-amber-200 font-bold text-xs transition shadow-md cursor-pointer shrink-0 flex items-center gap-2 border border-slate-800"
              >
                {endingImpersonation && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Encerrar Suporte e Voltar ao Admin SaaS</span>
              </button>
            </div>
          )}

          {/* Banners Globais / Comunicados Ativos */}
          {activeBroadcasts.length > 0 && (
            <div className="px-4 sm:px-6 lg:px-8 pt-3 space-y-2 max-w-7xl w-full mx-auto">
              {activeBroadcasts.map((b) => {
                let bannerStyle = 'bg-blue-50 border-blue-200 text-blue-900';
                let icon = <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />;
                let btnStyle = 'bg-blue-600 hover:bg-blue-700 text-white';

                if (b.type === 'WARNING') {
                  bannerStyle = 'bg-amber-50 border-amber-200 text-amber-900';
                  icon = <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />;
                  btnStyle = 'bg-amber-600 hover:bg-amber-700 text-white';
                } else if (b.type === 'ALERT') {
                  bannerStyle = 'bg-rose-50 border-rose-200 text-rose-900';
                  icon = <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />;
                  btnStyle = 'bg-rose-600 hover:bg-rose-700 text-white';
                } else if (b.type === 'PROMO') {
                  bannerStyle = 'bg-purple-50 border-purple-200 text-purple-900';
                  icon = <Tag className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />;
                  btnStyle = 'bg-purple-600 hover:bg-purple-700 text-white';
                }

                const isExternal = b.link_url?.startsWith('http');

                return (
                  <div
                    key={b.id}
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs ${bannerStyle}`}
                  >
                    <div className="flex items-start gap-2.5">
                      {icon}
                      <div>
                        <div className="text-xs font-bold">{b.title}</div>
                        <div className="text-xs opacity-90 mt-0.5">{b.message}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      {b.link_url && (
                        isExternal ? (
                          <a
                            href={b.link_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-xs ${btnStyle}`}
                          >
                            <span>{b.link_text || 'Acessar'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <Link
                            href={b.link_url}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-xs ${btnStyle}`}
                          >
                            <span>{b.link_text || 'Acessar'}</span>
                          </Link>
                        )
                      )}

                      <button
                        onClick={() => handleDismissBroadcast(b.id)}
                        className="p-1 rounded-lg hover:bg-black/10 transition text-slate-500 hover:text-slate-800 cursor-pointer"
                        title="Fechar comunicado"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Banner de Atualização Automática (Electron Desktop) */}
          <DesktopUpdateBanner />

          {/* Topbar Universal Desktop — Limpa, Compacta e Sem Clutter */}
          <header className="hidden lg:flex h-14 border-b border-slate-200 bg-white px-5 items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-3">
              {/* Botão de Toggle da Barra Lateral no Topbar */}
              <button
                onClick={toggleSidebarCollapse}
                title={sidebarCollapsed ? "Expandir barra lateral (Ctrl+B)" : "Recolher barra lateral (Ctrl+B)"}
                className="p-2 -ml-1 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition cursor-pointer flex items-center justify-center shadow-2xs"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4 text-slate-700" />
                ) : (
                  <PanelLeftClose className="w-4 h-4 text-slate-700" />
                )}
              </button>

              <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                <Building2 className="w-4 h-4 text-slate-400" />
                <span className="font-bold text-slate-800">
                  {organization?.nome_fantasia || organization?.razao_social || 'Minha Distribuidora'}
                </span>
                <span className="text-slate-300">/</span>
                <span className="text-slate-500">
                  {organization?.cidade ? `Galpão ${organization.cidade}` : 'Armazém Principal'}
                </span>
                <span className="inline-flex items-center gap-1.5 ml-2 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-medium font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Operação Ativa
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                <span className="font-mono text-slate-600">Doca 04</span>
                <span className="text-slate-300">•</span>
                <span className="font-mono text-slate-600">Turno A</span>
              </div>

              <div className="h-4 w-px bg-slate-200" />

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-900 block leading-tight">
                    {user?.nome || user?.name || 'Administrador Geral'}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {user?.cargo || user?.perfil || 'Gerência de Operações'}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sair da sessão"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Header Mobile */}
          <div className="h-16 lg:hidden border-b border-slate-200 bg-white px-4 flex items-center justify-between sticky top-0 z-30">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <OmniStockLogo variant="full" theme="light" size="xs" />
            <div className="flex items-center gap-2">
              {isDemoAccount && (
                <button
                  onClick={handleExitToLanding}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-orange-50 text-[#EA580C] border border-orange-200 text-[11px] font-bold shadow-xs cursor-pointer"
                  title="Encerrar teste e voltar ao início"
                >
                  <span>Sair Demo</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
              <button
                onClick={() => setQuickOpModalOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-[#FF5F15] to-[#EA580C] text-white text-xs font-bold shadow-xs cursor-pointer"
                title="Lançamento Rápido de Estoque"
              >
                <Zap className="w-3 h-3 fill-current" />
                <span>Operação</span>
              </button>
            </div>
          </div>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {/* Banner de Contagem Regressiva do Período de Testes (Trial de 14 Dias) */}
            {subscriptionStatus === 'TRIAL' && trialInfo && (
              <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-orange-100 flex items-center gap-1.5">
                      <span>Período de Avaliação Gratuita</span>
                      <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                        Plano Pro Completo
                      </span>
                    </div>
                    <div className="text-sm font-bold text-white mt-0.5">
                      {trialInfo.days_left > 1
                        ? `Restam ${trialInfo.days_left} dias para explorar todos os recursos do OmniStock.`
                        : trialInfo.days_left === 1
                        ? `Último dia de teste gratuito! Ative seu plano para não interromper a operação.`
                        : `Seu período de teste encerra hoje.`}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <a
                    href="https://wa.me/5511999999999?text=Ol%C3%A1!%20Estou%20testando%20o%20OmniStock%20e%20gostaria%20de%20tirar%20d%C3%BAvidas%20sobre%20os%20planos."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-xl bg-white text-orange-950 font-bold text-xs hover:bg-orange-50 transition shadow-xs flex items-center gap-1.5"
                  >
                    <span>Falar com Consultor</span>
                    <ExternalLink className="w-3.5 h-3.5 text-orange-600" />
                  </a>
                </div>
              </div>
            )}

            {/* Bloqueio de Acesso por Assinatura Suspensa / Trial Expirado */}
            {subscriptionStatus === 'SUSPENSO' && !user?.is_super_admin ? (
              <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-lg mx-auto my-12 shadow-xl">
                <div className="w-16 h-16 rounded-2xl bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-4">
                  <AlertOctagon className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">Período de Avaliação Encerrado</h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Os 14 dias de teste gratuito da sua distribuidora expiraram. Seus dados e configurações continuam preservados com total segurança. Para reativar o acesso de toda a equipe, escolha seu plano comercial.
                </p>
                <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <a
                    href="https://wa.me/5511999999999?text=Ol%C3%A1!%20Meu%20per%C3%ADodo%20de%20testes%20no%20OmniStock%20expirou%20e%20gostaria%20de%20ativar%20meu%20plano."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold rounded-xl text-sm transition shadow-md"
                  >
                    <span>Falar com Consultor Comercial</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    onClick={handleLogout}
                    className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition cursor-pointer"
                  >
                    Sair da Conta
                  </button>
                </div>
              </div>
            ) : isModuleLocked ? (
              <ModuleGate module={requiredModule} />
            ) : isUnauthorized ? (
              <div className="bg-white rounded-xl border border-rose-200 p-8 text-center max-w-md mx-auto my-12 shadow-xs">
                <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
                <h2 className="text-lg font-bold text-slate-900">Acesso Restrito</h2>
                <p className="text-sm text-slate-500 mt-2">
                  Seu perfil ({user?.perfil || user?.role}) não possui autorização para acessar esta funcionalidade.
                </p>
                <Link
                  href="/dashboard"
                  className="mt-6 inline-flex items-center justify-center px-4 py-2 bg-[#FF5F15] hover:bg-[#EA580C] text-white font-bold rounded-xl text-sm transition-colors shadow-xs"
                >
                  Voltar ao Dashboard
                </Link>
              </div>
            ) : (
              children
            )}
          </main>

          {/* Modal Universal de Operação Expressa (3 Cliques) */}
          <QuickOperationModal
            isOpen={quickOpModalOpen}
            onClose={() => setQuickOpModalOpen(false)}
            onSuccess={() => {
              // Recarrega dados da página atual se houver função de reload
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('stock-updated'));
              }
            }}
          />
        </div>
      </div>
    </AuthContext.Provider>
  );
}

export default AppLayout;
