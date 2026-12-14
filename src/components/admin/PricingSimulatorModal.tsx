'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  X, 
  Calculator, 
  Package, 
  Boxes, 
  ShoppingCart, 
  TrendingUp, 
  Warehouse, 
  Truck, 
  DollarSign, 
  BarChart3, 
  Check, 
  ShieldCheck, 
  Building2, 
  Mail, 
  Phone, 
  MapPin, 
  Info,
  Calendar,
  Percent,
  ChevronRight,
  Send,
  Save,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { SaaSModuleKey, BillingCycle, SaaSQuote } from '@/lib/db/types';

interface ModuleConfig {
  key: SaaSModuleKey;
  name: string;
  tagline: string;
  price: number;
  icon: any;
  isCore: boolean;
  color: string;
}

const MODULES_INFO: ModuleConfig[] = [
  {
    key: 'cadastros',
    name: 'Cadastros Base',
    tagline: 'Produtos, clientes e fornecedores',
    price: 0,
    icon: Package,
    isCore: true,
    color: 'text-blue-400 bg-blue-950/40 border-blue-800',
  },
  {
    key: 'estoque',
    name: 'Estoque & Armazenagem',
    tagline: 'Saldos, inventário e depósitos',
    price: 0,
    icon: Boxes,
    isCore: true,
    color: 'text-indigo-400 bg-indigo-950/40 border-indigo-800',
  },
  {
    key: 'vendas',
    name: 'Vendas & Pedidos',
    tagline: 'Pedidos, tabelas e vendedores',
    price: 0,
    icon: TrendingUp,
    isCore: true,
    color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800',
  },
  {
    key: 'compras',
    name: 'Compras & Suprimentos',
    tagline: 'Cotações, pedidos de compra e recebimento',
    price: 99,
    icon: ShoppingCart,
    isCore: false,
    color: 'text-amber-400 bg-amber-950/40 border-amber-800',
  },
  {
    key: 'wms',
    name: 'WMS Avançado',
    tagline: 'Fila de separação, bipagem e expedição',
    price: 149,
    icon: Warehouse,
    isCore: false,
    color: 'text-purple-400 bg-purple-950/40 border-purple-800',
  },
  {
    key: 'logistica',
    name: 'Logística & Frotas',
    tagline: 'Romaneios, rotas e painel do motorista',
    price: 199,
    icon: Truck,
    isCore: false,
    color: 'text-cyan-400 bg-cyan-950/40 border-cyan-800',
  },
  {
    key: 'financeiro',
    name: 'Financeiro & Faturamento',
    tagline: 'Contas a pagar/receber, DFC e comissões',
    price: 149,
    icon: DollarSign,
    isCore: false,
    color: 'text-green-400 bg-green-950/40 border-green-800',
  },
  {
    key: 'relatorios',
    name: 'Relatórios & BI',
    tagline: 'Curvas ABC, margens e relatórios executivos',
    price: 99,
    icon: BarChart3,
    isCore: false,
    color: 'text-rose-400 bg-rose-950/40 border-rose-800',
  },
];

interface LiveCalculation {
  skus_count: number;
  users_count: number;
  warehouses_count: number;
  selected_modules: SaaSModuleKey[];
  billing_cycle: BillingCycle;
  tier_name: string;
  included_users: number;
  included_warehouses: number;
  extra_users: number;
  extra_warehouses: number;
  base_skus_price: number;
  extra_users_price: number;
  extra_warehouses_price: number;
  modules_price: number;
  modules_breakdown: {
    module: SaaSModuleKey;
    label: string;
    price: number;
    included: boolean;
  }[];
  subtotal_monthly: number;
  discount_percent: number;
  commercial_discount_amount: number;
  annual_discount_percent: number;
  annual_discount_amount: number;
  monthly_price: number;
  annual_price: number;
  setup_fee: number;
  annual_savings: number;
}

interface PricingSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (quote: SaaSQuote, message: string) => void;
  initialQuote?: SaaSQuote | null;
}

export default function PricingSimulatorModal({
  isOpen,
  onClose,
  onSuccess,
  initialQuote,
}: PricingSimulatorModalProps) {
  // Client Data
  const [clientName, setClientName] = useState(initialQuote?.client_name || '');
  const [clientTradeName, setClientTradeName] = useState(initialQuote?.client_trade_name || '');
  const [clientDocument, setClientDocument] = useState(initialQuote?.client_document || '');
  const [clientEmail, setClientEmail] = useState(initialQuote?.client_email || '');
  const [clientPhone, setClientPhone] = useState(initialQuote?.client_phone || '');
  const [city, setCity] = useState(initialQuote?.city || '');
  const [state, setState] = useState(initialQuote?.state || 'SP');
  const [notes, setNotes] = useState(initialQuote?.notes || '');

  // Sizing Controls
  const [skusCount, setSkusCount] = useState<number>(initialQuote?.skus_count ?? 2500);
  const [usersCount, setUsersCount] = useState<number>(initialQuote?.users_count ?? 5);
  const [warehousesCount, setWarehousesCount] = useState<number>(initialQuote?.warehouses_count ?? 1);
  const [selectedModules, setSelectedModules] = useState<SaaSModuleKey[]>(
    initialQuote?.selected_modules ?? ['cadastros', 'estoque', 'vendas', 'compras']
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(initialQuote?.billing_cycle ?? 'ANUAL');
  const [discountPercent, setDiscountPercent] = useState<number>(initialQuote?.discount_percent ?? 0);
  const [customSetupFee, setCustomSetupFee] = useState<number | ''>(
    initialQuote?.setup_fee !== undefined ? initialQuote.setup_fee : ''
  );

  // Live Calculation State
  const [calculation, setCalculation] = useState<LiveCalculation | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Suggested setup based on SKU count
  const suggestedSetup = skusCount > 15000 ? 2500 : skusCount > 5000 ? 1500 : 800;
  const currentSetup = customSetupFee === '' ? suggestedSetup : Number(customSetupFee);

  // Toggle Module
  const toggleModule = (modKey: SaaSModuleKey) => {
    // Core modules can be kept always or toggled if desired, but core are standard
    setSelectedModules((prev) => {
      const exists = prev.includes(modKey);
      if (exists) {
        return prev.filter((k) => k !== modKey);
      } else {
        return [...prev, modKey];
      }
    });
  };

  // Perform Live Calculation via API
  const performCalculation = useCallback(async () => {
    setCalculating(true);
    try {
      const res = await fetch('/api/saas/quotes/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skus_count: skusCount,
          users_count: usersCount,
          warehouses_count: warehousesCount,
          modules: selectedModules,
          billing_cycle: billingCycle,
          discount_percent: discountPercent,
          setup_fee: customSetupFee === '' ? undefined : Number(customSetupFee),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.calculation) {
          setCalculation(data.calculation);
        }
      }
    } catch (err) {
      console.error('Erro ao calcular precificação:', err);
    } finally {
      setCalculating(false);
    }
  }, [skusCount, usersCount, warehousesCount, selectedModules, billingCycle, discountPercent, customSetupFee]);

  // Debounced auto-calculate whenever parameters change
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      performCalculation();
    }, 150);
    return () => clearTimeout(timer);
  }, [performCalculation, isOpen]);

  if (!isOpen) return null;

  // Handle Save Quote
  const handleSaveQuote = async (status: 'RASCUNHO' | 'ENVIADO') => {
    setErrorMsg(null);
    if (!clientName.trim()) {
      setErrorMsg('Informe a Razão Social ou Nome da Distribuidora.');
      return;
    }
    if (!clientEmail.trim()) {
      setErrorMsg('Informe o E-mail de contato da Distribuidora.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        client_name: clientName.trim(),
        client_trade_name: clientTradeName.trim() || undefined,
        client_document: clientDocument.trim() || undefined,
        client_email: clientEmail.trim(),
        client_phone: clientPhone.trim() || undefined,
        city: city.trim() || undefined,
        state: state.trim() || undefined,
        skus_count: skusCount,
        users_count: usersCount,
        warehouses_count: warehousesCount,
        selected_modules: selectedModules,
        billing_cycle: billingCycle,
        discount_percent: discountPercent,
        setup_fee: currentSetup,
        status: status,
        notes: notes.trim() || undefined,
      };

      const res = await fetch('/api/saas/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao gerar proposta comercial');
      }

      onSuccess(data.quote, `Proposta ${data.quote.quote_number} criada com sucesso!`);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao salvar proposta');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-6xl w-full max-h-[94vh] flex flex-col shadow-2xl overflow-hidden ring-1 ring-white/10">
        
        {/* Header Modal */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#FF5F15] to-[#EA580C] flex items-center justify-center text-white shadow-lg shadow-orange-500/25">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Simulador de Precificação Dinâmica & Gerador de Propostas
                </h2>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Cálculo Ativo
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Dimensione o plano sob medida para o prospect com cálculo em tempo real e regras comerciais SaaS.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mensagem de Erro se houver */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)} className="text-rose-400 hover:text-white text-xs">✕</button>
          </div>
        )}

        {/* Body do Simulador dividido em 2 colunas: Controles e Painel ao Vivo */}
        <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Coluna da Esquerda (Controles & Dados): 7 colunas */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Bloco 1: Dados do Cliente Prospect */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-400" />
                  1. Dados do Prospect / Distribuidora
                </h3>
                <span className="text-[11px] text-slate-500">* Campos essenciais</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Razão Social / Nome da Empresa *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Distribuidora Central de Alimentos Ltda"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full text-xs bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Nome Fantasia
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Central Distribuidora"
                    value={clientTradeName}
                    onChange={(e) => setClientTradeName(e.target.value)}
                    className="w-full text-xs bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    CNPJ / CPF
                  </label>
                  <input
                    type="text"
                    placeholder="00.000.000/0001-00"
                    value={clientDocument}
                    onChange={(e) => setClientDocument(e.target.value)}
                    className="w-full text-xs bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    E-mail do Decisor Comercial *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="diretoria@centraldistribuidora.com"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className="w-full text-xs bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    placeholder="(11) 98765-4321"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    className="w-full text-xs bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Cidade
                  </label>
                  <input
                    type="text"
                    placeholder="Campinas"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full text-xs bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    UF / Estado
                  </label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value.toUpperCase())}
                    className="w-full text-xs bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 focus:outline-hidden focus:border-indigo-500 transition"
                  >
                    {['SP', 'RJ', 'MG', 'RS', 'PR', 'SC', 'BA', 'PE', 'CE', 'GO', 'ES', 'DF', 'MT', 'MS', 'PA', 'AM'].map((uf) => (
                      <option key={uf} value={uf}>{uf}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Bloco 2: Dimensionamento de Volume (SKUs, Usuários, Galpões) */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 sm:p-5 space-y-5">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Boxes className="w-4 h-4 text-indigo-400" />
                2. Dimensionamento da Operação
              </h3>

              {/* Slider de Volume de SKUs */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                    Volume de SKUs (Itens Cadastrados)
                    <span className="text-[10px] text-indigo-400 font-mono bg-indigo-950 px-1.5 py-0.2 rounded border border-indigo-900">
                      {calculation?.tier_name || 'Calculando...'}
                    </span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-white font-mono">
                      {skusCount.toLocaleString('pt-BR')} SKUs
                    </span>
                  </div>
                </div>

                {/* Range Slider */}
                <input
                  type="range"
                  min="500"
                  max="60000"
                  step="500"
                  value={skusCount}
                  onChange={(e) => setSkusCount(Number(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />

                {/* Badges Visuais das Faixas */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mt-2.5">
                  <button
                    type="button"
                    onClick={() => setSkusCount(1000)}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] text-center transition cursor-pointer ${
                      skusCount <= 1000
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300 font-bold'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    Até 1k (Starter)
                    <div className="text-[10px] text-slate-500 font-mono">R$ 199/mês</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSkusCount(5000)}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] text-center transition cursor-pointer ${
                      skusCount > 1000 && skusCount <= 5000
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300 font-bold'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    Até 5k (Growth)
                    <div className="text-[10px] text-slate-500 font-mono">R$ 399/mês</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSkusCount(15000)}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] text-center transition cursor-pointer ${
                      skusCount > 5000 && skusCount <= 15000
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300 font-bold'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    Até 15k (Pro)
                    <div className="text-[10px] text-slate-500 font-mono">R$ 699/mês</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSkusCount(35000)}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] text-center transition cursor-pointer ${
                      skusCount > 15000
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300 font-bold'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    15k+ (Enterprise)
                    <div className="text-[10px] text-slate-500 font-mono">R$ 1.199/mês</div>
                  </button>
                </div>
              </div>

              {/* Contadores de Usuários e Galpões */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {/* Contador de Usuários */}
                <div className="bg-slate-900/80 border border-slate-800/90 rounded-xl p-3.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-200">
                      Usuários Operacionais
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {calculation?.included_users ?? 2} inclusos no plano
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-3">
                    Estoquistas, vendedores, motoristas e gestores
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setUsersCount(Math.max(1, usersCount - 1))}
                        className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center transition cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-12 text-center font-extrabold text-base text-white font-mono">
                        {usersCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setUsersCount(usersCount + 1)}
                        className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center transition cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <div className="text-right">
                      {usersCount > (calculation?.included_users ?? 2) ? (
                        <span className="text-[11px] font-bold text-amber-400 block font-mono">
                          +{usersCount - (calculation?.included_users ?? 2)} extra (+R$ {(usersCount - (calculation?.included_users ?? 2)) * 39}/mês)
                        </span>
                      ) : (
                        <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                          <Check className="w-3 h-3" /> Todos inclusos
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Contador de Galpões */}
                <div className="bg-slate-900/80 border border-slate-800/90 rounded-xl p-3.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-200">
                      Galpões / Depósitos
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {calculation?.included_warehouses ?? 1} incluso no plano
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-3">
                    Centros de distribuição físicos ou filiais
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setWarehousesCount(Math.max(1, warehousesCount - 1))}
                        className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center transition cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-12 text-center font-extrabold text-base text-white font-mono">
                        {warehousesCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setWarehousesCount(warehousesCount + 1)}
                        className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center transition cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <div className="text-right">
                      {warehousesCount > (calculation?.included_warehouses ?? 1) ? (
                        <span className="text-[11px] font-bold text-amber-400 block font-mono">
                          +{warehousesCount - (calculation?.included_warehouses ?? 1)} extra (+R$ {(warehousesCount - (calculation?.included_warehouses ?? 1)) * 120}/mês)
                        </span>
                      ) : (
                        <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                          <Check className="w-3 h-3" /> Incluso
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bloco 3: Módulos do Sistema (Chips Interativos) */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                    <Package className="w-4 h-4 text-indigo-400" />
                    3. Módulos & Recursos Contratados
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Selecione os módulos necessários para a operação da distribuidora.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded-full border border-indigo-800">
                  {selectedModules.length} de 8 ativos
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MODULES_INFO.map((mod) => {
                  const isSelected = selectedModules.includes(mod.key);
                  const Icon = mod.icon;

                  return (
                    <div
                      key={mod.key}
                      onClick={() => toggleModule(mod.key)}
                      className={`p-3 rounded-xl border transition cursor-pointer select-none flex items-start justify-between gap-2.5 ${
                        isSelected
                          ? 'bg-slate-900 border-indigo-500/80 shadow-xs ring-1 ring-indigo-500/30'
                          : 'bg-slate-950/80 border-slate-800/80 hover:border-slate-700 opacity-60'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                            isSelected ? mod.color : 'text-slate-500 bg-slate-900 border-slate-800'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white leading-tight">
                              {mod.name}
                            </span>
                            {mod.isCore && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                Core
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                            {mod.tagline}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {mod.isCore ? (
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-900">
                            Incluso
                          </span>
                        ) : (
                          <span
                            className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded border ${
                              isSelected
                                ? 'text-indigo-300 bg-indigo-950/60 border-indigo-800'
                                : 'text-slate-500 bg-slate-900 border-slate-800'
                            }`}
                          >
                            +R$ {mod.price}/mês
                          </span>
                        )}
                        <div className="mt-1 flex justify-end">
                          <div
                            className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] transition ${
                              isSelected ? 'bg-indigo-600 text-white' : 'border border-slate-700'
                            }`}
                          >
                            {isSelected && <Check className="w-2.5 h-2.5" />}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bloco 4: Ciclo de Faturamento, Desconto & Setup */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 sm:p-5 space-y-4">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Percent className="w-4 h-4 text-indigo-400" />
                4. Condições Comerciais & Descontos
              </h3>

              {/* Ciclo de Faturamento Mensal vs Anual */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-2">
                  Ciclo de Faturamento
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setBillingCycle('MENSAL')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      billingCycle === 'MENSAL'
                        ? 'bg-slate-900 border-indigo-500 text-white shadow-sm'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Mensalidade Sem Fidelidade</span>
                      <div className={`w-3.5 h-3.5 rounded-full border ${billingCycle === 'MENSAL' ? 'bg-indigo-600 border-indigo-400' : 'border-slate-700'}`} />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">Cobrança mês a mês recorrente</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBillingCycle('ANUAL')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer relative overflow-hidden ${
                      billingCycle === 'ANUAL'
                        ? 'bg-gradient-to-r from-emerald-950/50 to-slate-900 border-emerald-500 text-white shadow-sm'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-300">Contrato Anual</span>
                      <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 shadow-xs">
                        15% OFF (2 meses grátis)
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-300 mt-1">
                      Fidelidade de 12 meses com maior margem de economia
                    </p>
                  </button>
                </div>
              </div>

              {/* Desconto Comercial e Taxa de Setup */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-300">
                      Desconto Comercial Negociado (%)
                    </label>
                    <span className="text-xs font-mono font-bold text-indigo-400">
                      {discountPercent}% OFF
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    step="1"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(Number(e.target.value))}
                    className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                    <span>0%</span>
                    <span>10%</span>
                    <span>20%</span>
                    <span>30%</span>
                    <span>40%</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-300">
                      Taxa de Implantação / Setup (R$)
                    </label>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Sugestão: R$ {suggestedSetup}
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs text-slate-500 font-mono">R$</span>
                    <input
                      type="number"
                      min="0"
                      step="50"
                      placeholder={String(suggestedSetup)}
                      value={customSetupFee}
                      onChange={(e) => setCustomSetupFee(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full text-xs bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-slate-100 font-mono focus:outline-hidden focus:border-indigo-500 transition"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Cobrança única de onboarding, configuração e treinamento
                  </p>
                </div>
              </div>

              {/* Observações da Proposta */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Notas / Observações Comerciais
                </label>
                <textarea
                  rows={2}
                  placeholder="Ex: Condição especial para assinatura até o fim da semana. Inclui treinamento para 5 operadores."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 transition resize-none"
                />
              </div>

            </div>

          </div>

          {/* Coluna da Direita (Painel ao Vivo de Preço): 5 colunas sticky */}
          <div className="lg:col-span-5">
            <div className="bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950/50 border border-indigo-500/30 rounded-3xl p-5 sm:p-6 shadow-xl sticky top-2 flex flex-col justify-between space-y-6">
              
              <div>
                {/* Header do Painel */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                      Live Pricing Calculator
                    </h3>
                  </div>
                  <span className="text-[11px] text-indigo-400 font-mono bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-900">
                    {billingCycle}
                  </span>
                </div>

                {/* Grande Destaque do Preço Final */}
                <div className="mt-5 text-center p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80">
                  <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">
                    Mensalidade Líquida Sugerida
                  </span>
                  
                  <div className="mt-2 flex items-baseline justify-center gap-1">
                    <span className="text-base text-slate-400 font-mono">R$</span>
                    <span className="text-4xl sm:text-5xl font-black text-white font-mono tracking-tight">
                      {calculation ? calculation.monthly_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '...'}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">/mês</span>
                  </div>

                  {billingCycle === 'ANUAL' && calculation && calculation.annual_savings > 0 && (
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] font-semibold">
                      <Percent className="w-3 h-3" />
                      Economia anual de R$ {calculation.annual_savings.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </div>
                  )}
                </div>

                {/* Detalhamento Transparente dos Custos */}
                <div className="mt-6 space-y-2.5 text-xs">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                    Composição Transparente do Preço
                  </span>

                  {/* Preço Base de SKUs */}
                  <div className="flex items-center justify-between py-1 text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-slate-400" />
                      <span>Faixa Base de SKUs ({calculation?.tier_name || `${skusCount} SKUs`})</span>
                    </span>
                    <span className="font-mono font-bold text-white">
                      R$ {calculation?.base_skus_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
                    </span>
                  </div>

                  {/* Usuários Extras */}
                  <div className="flex items-center justify-between py-1 text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <span>Operadores Extras</span>
                      <span className="text-[10px] text-slate-400">
                        ({calculation?.extra_users || 0} x R$ 39)
                      </span>
                    </span>
                    <span className="font-mono text-white">
                      R$ {calculation?.extra_users_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
                    </span>
                  </div>

                  {/* Galpões Extras */}
                  <div className="flex items-center justify-between py-1 text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <span>Depósitos Extras</span>
                      <span className="text-[10px] text-slate-400">
                        ({calculation?.extra_warehouses || 0} x R$ 120)
                      </span>
                    </span>
                    <span className="font-mono text-white">
                      R$ {calculation?.extra_warehouses_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
                    </span>
                  </div>

                  {/* Módulos Adicionais */}
                  <div className="flex items-center justify-between py-1 text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <span>Módulos Adicionais (Add-ons)</span>
                    </span>
                    <span className="font-mono text-white">
                      R$ {calculation?.modules_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
                    </span>
                  </div>

                  {/* Subtotal Mensal Bruto */}
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-slate-400">
                    <span>Subtotal Bruto / Tabela</span>
                    <span className="font-mono">
                      R$ {calculation?.subtotal_monthly.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
                    </span>
                  </div>

                  {/* Desconto Comercial */}
                  {calculation && calculation.commercial_discount_amount > 0 && (
                    <div className="flex items-center justify-between text-emerald-400">
                      <span>Desconto Comercial (-{calculation.discount_percent}%)</span>
                      <span className="font-mono">
                        - R$ {calculation.commercial_discount_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}

                  {/* Desconto Anual */}
                  {calculation && calculation.annual_discount_amount > 0 && (
                    <div className="flex items-center justify-between text-emerald-400">
                      <span>Desconto Plano Anual (-15%)</span>
                      <span className="font-mono">
                        - R$ {calculation.annual_discount_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}

                  {/* Taxa de Setup */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-slate-300">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Taxa de Implantação (Setup)</span>
                    </span>
                    <span className="font-mono font-bold text-indigo-300">
                      R$ {currentSetup.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  {/* Investimento no Primeiro Ano */}
                  {billingCycle === 'ANUAL' && calculation && (
                    <div className="p-2.5 rounded-xl bg-indigo-950/40 border border-indigo-900/60 mt-3 text-[11px] text-indigo-300 flex items-center justify-between font-mono">
                      <span>Investimento Total 1º Ano (12m + Setup):</span>
                      <span className="font-bold text-white text-xs">
                        R$ {(calculation.annual_price + currentSetup).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Botões de Ação para Salvar a Proposta */}
              <div className="pt-4 border-t border-slate-800 space-y-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSaveQuote('ENVIADO')}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-extrabold text-xs shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Gerando Orçamento...' : 'Salvar & Emitir Proposta Comercial'}</span>
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSaveQuote('RASCUNHO')}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5 text-slate-400" />
                    <span>Salvar Rascunho</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-semibold transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
