'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { 
  Supplier, 
  Customer, 
  ProductItem, 
  PurchaseOrderRecord, 
  SalesOrderRecord, 
  StockMovementRecord, 
  AuditLogRecord 
} from '@/lib/services/distributor-operations';
import { 
  Boxes, 
  Plus, 
  Search, 
  ArrowDownLeft, 
  ArrowUpRight, 
  AlertTriangle, 
  Warehouse as WarehouseIcon, 
  CheckCircle2, 
  Clock, 
  ShoppingCart, 
  CheckSquare, 
  Truck, 
  RefreshCw,
  LayoutDashboard,
  MapPin,
  Barcode,
  ClipboardList,
  ArrowRight,
  PackageCheck,
  Building2,
  Users,
  ShieldCheck,
  DollarSign,
  FileText
} from 'lucide-react';

function TenantAppContent() {
  const searchParams = useSearchParams();
  const requestedTenantId = searchParams.get('tenantId');

  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenant, setSelectedTenant] = useState<any | null>(null);

  // Estados dos dados reais do tenant
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [purchases, setPurchases] = useState<PurchaseOrderRecord[]>([]);
  const [orders, setOrders] = useState<SalesOrderRecord[]>([]);
  const [movements, setMovements] = useState<StockMovementRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Abas de navegação
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'products' | 'purchases' | 'orders' | 'picking' | 'checking' | 'shipping' | 'movements' | 'suppliers' | 'customers' | 'audit'
  >('dashboard');

  // Estado da prancheta de picking ativa
  const [activePickingOrderId, setActivePickingOrderId] = useState<string | null>(null);

  // Modais de criação
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [isReceiveModalOpen, setIsReceiveModalOpen] = useState(false);
  const [selectedPurchaseToReceive, setSelectedPurchaseToReceive] = useState<PurchaseOrderRecord | null>(null);
  const [receiveDocNumber, setReceiveDocNumber] = useState('');

  // Modal de expedição
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [selectedOrderToDispatch, setSelectedOrderToDispatch] = useState<SalesOrderRecord | null>(null);
  const [dispatchVolumeCount, setDispatchVolumeCount] = useState(1);
  const [dispatchCarrier, setDispatchCarrier] = useState('');
  const [dispatchDriver, setDispatchDriver] = useState('');

  // Formulários
  const [newSupplierData, setNewSupplierData] = useState({
    corporateName: '',
    tradeName: '',
    cnpj: '',
    phone: '',
    email: '',
    address: '',
    contactName: '',
  });

  const [newCustomerData, setNewCustomerData] = useState({
    name: '',
    cnpjOrCpf: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: 'SP',
    creditLimit: 10000,
    priceTable: 'ATACADO' as 'VAREJO' | 'ATACADO' | 'DISTRIBUIDOR',
  });

  const [newProductData, setNewProductData] = useState({
    name: '',
    sku: '',
    barcode: '',
    category: 'Alimentos',
    unit: 'CX',
    costPrice: 0,
    sellingPrice: 0,
    minStock: 10,
    currentStock: 0,
    location: 'Corredor A → Prateleira 01',
    warehouseId: 'wh-main'
  });

  const [newPurchaseSupplierId, setNewPurchaseSupplierId] = useState('');
  const [newPurchaseProductId, setNewPurchaseProductId] = useState('');
  const [newPurchaseQty, setNewPurchaseQty] = useState(10);
  const [newPurchaseCost, setNewPurchaseCost] = useState(50);

  const [newOrderCustomerId, setNewOrderCustomerId] = useState('');
  const [newOrderProductId, setNewOrderProductId] = useState('');
  const [newOrderQty, setNewOrderQty] = useState(1);
  const [newOrderPriority, setNewOrderPriority] = useState<'NORMAL' | 'ALTA' | 'URGENTE'>('NORMAL');

  // Inicialização
  useEffect(() => {
    async function init() {
      try {
        const res = await fetch('/api/tenants');
        const data = await res.json();
        if (data.tenants && data.tenants.length > 0) {
          setTenants(data.tenants);
          const current = requestedTenantId 
            ? data.tenants.find((t: any) => t.id === requestedTenantId) || data.tenants[0]
            : data.tenants[0];
          setSelectedTenant(current);
        }
      } catch (err) {
        console.error('Erro ao buscar empresas:', err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [requestedTenantId]);

  // Carregar dados operacionais do tenant ativo
  const loadOperations = async () => {
    if (!selectedTenant) return;
    try {
      const res = await fetch(`/api/tenants/${selectedTenant.id}/operations`);
      const data = await res.json();
      setSuppliers(data.suppliers || []);
      setCustomers(data.customers || []);
      setProducts(data.products || []);
      setPurchases(data.purchases || []);
      setOrders(data.orders || []);
      setMovements(data.movements || []);
      setAuditLogs(data.auditLogs || []);
      setDashboard(data.dashboard || null);

      if (data.suppliers.length > 0 && !newPurchaseSupplierId) {
        setNewPurchaseSupplierId(data.suppliers[0].id);
      }
      if (data.customers.length > 0 && !newOrderCustomerId) {
        setNewOrderCustomerId(data.customers[0].id);
      }
      if (data.products.length > 0) {
        if (!newPurchaseProductId) setNewPurchaseProductId(data.products[0].id);
        if (!newOrderProductId) setNewOrderProductId(data.products[0].id);
      }
    } catch (err) {
      console.error('Erro ao carregar operações:', err);
    }
  };

  useEffect(() => {
    loadOperations();
  }, [selectedTenant]);

  // Executa uma ação na API operacional
  const executeOperation = async (action: string, payload: any) => {
    if (!selectedTenant) return;
    try {
      const res = await fetch(`/api/tenants/${selectedTenant.id}/operations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Erro na operação');
        return false;
      }
      await loadOperations();
      return true;
    } catch (err) {
      console.error(err);
      alert('Falha de comunicação');
      return false;
    }
  };

  // --------------------------------------------------------------------------
  // HANDLERS DO FLUXO PRINCIPAL
  // --------------------------------------------------------------------------

  // 1. Cadastrar Fornecedor
  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await executeOperation('CREATE_SUPPLIER', { ...newSupplierData, status: 'ACTIVE' });
    if (ok) {
      setIsSupplierModalOpen(false);
      setNewSupplierData({ corporateName: '', tradeName: '', cnpj: '', phone: '', email: '', address: '', contactName: '' });
    }
  };

  // 2. Cadastrar Cliente
  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await executeOperation('CREATE_CUSTOMER', { ...newCustomerData, status: 'ACTIVE' });
    if (ok) {
      setIsCustomerModalOpen(false);
      setNewCustomerData({ name: '', cnpjOrCpf: '', phone: '', email: '', address: '', city: '', state: 'SP', creditLimit: 10000, priceTable: 'ATACADO' });
    }
  };

  // 3. Cadastrar Produto
  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await executeOperation('CREATE_PRODUCT', { ...newProductData, status: 'ACTIVE' });
    if (ok) {
      setIsProductModalOpen(false);
      setNewProductData({ name: '', sku: '', barcode: '', category: 'Alimentos', unit: 'CX', costPrice: 0, sellingPrice: 0, minStock: 10, currentStock: 0, location: 'Corredor A → Prateleira 01', warehouseId: 'wh-main' });
    }
  };

  // 4. Criar Compra (Ordem de Compra)
  const handleCreatePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await executeOperation('CREATE_PURCHASE', {
      supplierId: newPurchaseSupplierId,
      items: [{ productId: newPurchaseProductId, quantity: Number(newPurchaseQty), unitCost: Number(newPurchaseCost) }]
    });
    if (ok) {
      setIsPurchaseModalOpen(false);
      setActiveTab('purchases');
    }
  };

  // 5. Receber Compra (Entrada no Estoque)
  const handleConfirmReceivePurchase = async () => {
    if (!selectedPurchaseToReceive) return;
    const ok = await executeOperation('RECEIVE_PURCHASE', {
      purchaseId: selectedPurchaseToReceive.id,
      documentNumber: receiveDocNumber || `NF-${Math.floor(10000 + Math.random() * 90000)}`,
      receivedBy: 'Almoxarife'
    });
    if (ok) {
      setIsReceiveModalOpen(false);
      setSelectedPurchaseToReceive(null);
      setReceiveDocNumber('');
      setActiveTab('movements'); // Mostra a entrada no Kardex
    }
  };

  // 6. Criar Pedido de Venda (Reservar Estoque)
  const handleCreateSalesOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await executeOperation('CREATE_SALES_ORDER', {
      customerId: newOrderCustomerId,
      priority: newOrderPriority,
      items: [{ productId: newOrderProductId, quantity: Number(newOrderQty) }]
    });
    if (ok) {
      setIsOrderModalOpen(false);
      setActiveTab('orders');
    }
  };

  // 7. Separar Item no Picking
  const handleToggleItemSeparated = async (orderId: string, itemId: string, currentSeparated: number, requested: number) => {
    const newQty = currentSeparated >= requested ? 0 : requested;
    await executeOperation('SEPARATE_ITEM', { orderId, itemId, quantitySeparated: newQty });
  };

  // 8. Aprovar Conferência
  const handleApproveChecking = async (orderId: string) => {
    const ok = await executeOperation('APPROVE_CHECKING', { orderId, inspectorName: 'Conferente de Carga' });
    if (ok) {
      setActiveTab('shipping');
    }
  };

  // 9. Expedir Pedido (Baixa Final no Estoque)
  const handleConfirmDispatch = async () => {
    if (!selectedOrderToDispatch) return;
    const ok = await executeOperation('DISPATCH_ORDER', {
      orderId: selectedOrderToDispatch.id,
      volumeCount: Number(dispatchVolumeCount),
      carrierName: dispatchCarrier || 'Transportadora Padrão',
      driverName: dispatchDriver,
      dispatcherName: 'Expedição Central'
    });
    if (ok) {
      setIsDispatchModalOpen(false);
      setSelectedOrderToDispatch(null);
      setDispatchCarrier('');
      setDispatchDriver('');
      setActiveTab('movements'); // Mostra a saída no Kardex
    }
  };

  const activePickingOrder = orders.find(o => o.id === activePickingOrderId);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center space-x-2 text-slate-600">
          <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
          <span>Carregando distribuidora operacional...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800">
      <Navbar activeTenantName={selectedTenant?.tradeName} />

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 w-full flex-1">
        
        {/* Cabeçalho de Contexto Operacional */}
        <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-xs mb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold text-base shadow-sm">
              {selectedTenant?.tradeName?.charAt(0) || 'D'}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-none">
                  {selectedTenant?.tradeName}
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-sm bg-blue-50 text-blue-700 border border-blue-200 uppercase">
                  {selectedTenant?.scale === 'large' ? 'Grande Distribuição' : 'Estoque Enxuto'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedTenant?.name} • CNPJ: {selectedTenant?.cnpjOrCpf}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-500 font-medium">Empresa:</span>
            <select
              value={selectedTenant?.id}
              onChange={(e) => {
                const found = tenants.find(t => t.id === e.target.value);
                if (found) setSelectedTenant(found);
              }}
              className="text-xs font-semibold border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
            >
              {tenants.map(t => (
                <option key={t.id} value={t.id}>{t.tradeName}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Barra de Módulos Operacionais Conectados */}
        <div className="flex flex-wrap gap-1 bg-slate-200/80 p-1 rounded-xl mb-5 text-xs font-medium overflow-x-auto">
          <button
            onClick={() => { setActiveTab('dashboard'); setActivePickingOrderId(null); }}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg transition ${
              activeTab === 'dashboard' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-blue-600" />
            <span>Dashboard Real</span>
          </button>

          <button
            onClick={() => { setActiveTab('products'); setActivePickingOrderId(null); }}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg transition ${
              activeTab === 'products' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Boxes className="w-3.5 h-3.5 text-amber-600" />
            <span>Produtos & Estoque ({products.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('purchases'); setActivePickingOrderId(null); }}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg transition ${
              activeTab === 'purchases' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PackageCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Compras & Entrada ({purchases.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('orders'); setActivePickingOrderId(null); }}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg transition ${
              activeTab === 'orders' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5 text-indigo-600" />
            <span>Pedidos de Venda ({orders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('picking')}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg transition ${
              activeTab === 'picking' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
            <span>Separação (Picking)</span>
            {orders.filter(o => o.status === 'CONFIRMADO' || o.status === 'EM_SEPARACAO').length > 0 && (
              <span className="bg-emerald-600 text-white text-[10px] px-1.5 rounded-full font-bold">
                {orders.filter(o => o.status === 'CONFIRMADO' || o.status === 'EM_SEPARACAO').length}
              </span>
            )}
          </button>

          <button
            onClick={() => { setActiveTab('checking'); setActivePickingOrderId(null); }}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg transition ${
              activeTab === 'checking' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5 text-cyan-600" />
            <span>Conferência ({orders.filter(o => o.status === 'SEPARADO').length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('shipping'); setActivePickingOrderId(null); }}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg transition ${
              activeTab === 'shipping' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Truck className="w-3.5 h-3.5 text-blue-600" />
            <span>Expedição ({orders.filter(o => o.status === 'PRONTO_EXPEDICAO').length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('movements'); setActivePickingOrderId(null); }}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg transition ${
              activeTab === 'movements' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-purple-600" />
            <span>Kardex Auditável</span>
          </button>

          <button
            onClick={() => { setActiveTab('suppliers'); setActivePickingOrderId(null); }}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg transition ${
              activeTab === 'suppliers' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 text-slate-600" />
            <span>Fornecedores ({suppliers.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('customers'); setActivePickingOrderId(null); }}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg transition ${
              activeTab === 'customers' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-slate-600" />
            <span>Clientes ({customers.length})</span>
          </button>
        </div>

        {/* ======================================================== */}
        {/* 1. DASHBOARD REAL OPERACIONAL (ITEM 1) */}
        {/* ======================================================== */}
        {activeTab === 'dashboard' && dashboard && (
          <div className="space-y-4">
            {/* Grid dos KPIs Reais */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">Estoque Físico</span>
                <div className="text-xl font-bold text-slate-900 mt-0.5">{dashboard.estoqueTotal} un</div>
                <span className="text-[10px] text-slate-400">Total no armazém</span>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">Valor em Custo</span>
                <div className="text-xl font-bold text-emerald-700 mt-0.5">
                  R$ {dashboard.valorEstimadoEstoque.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
                <span className="text-[10px] text-slate-400">Saldo avaliado</span>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">Abaixo do Mínimo</span>
                <div className={`text-xl font-bold mt-0.5 ${dashboard.produtosAbaixoMinimo > 0 ? 'text-amber-600' : 'text-slate-900'}`}>
                  {dashboard.produtosAbaixoMinimo}
                </div>
                <span className="text-[10px] text-slate-400">Ponto de pedido</span>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">Aguardando Coleta</span>
                <div className="text-xl font-bold text-blue-700 mt-0.5">{dashboard.pedidosPendentes}</div>
                <span className="text-[10px] text-slate-400">Na fila de picking</span>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">Para Conferência</span>
                <div className="text-xl font-bold text-cyan-700 mt-0.5">{dashboard.pedidosAguardandoConferencia}</div>
                <span className="text-[10px] text-slate-400">Separados na doca</span>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">Prontos p/ Envio</span>
                <div className="text-xl font-bold text-emerald-700 mt-0.5">{dashboard.pedidosProntosExpedicao}</div>
                <span className="text-[10px] text-slate-400">Conferidos e liberados</span>
              </div>
            </div>

            {/* Painel do Fluxo Completo de Ponta a Ponta */}
            <div className="bg-white rounded-xl p-5 border border-slate-200">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                Esteira Operacional da Distribuidora (Fluxo Ponta a Ponta)
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-center text-xs">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="font-bold text-slate-800 block">1. Compras</span>
                  <span className="text-slate-500 text-[11px]">{purchases.filter(p => p.status === 'PEDIDA').length} aguardando</span>
                </div>

                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                  <span className="font-bold text-emerald-800 block">2. Recebimento</span>
                  <span className="text-emerald-600 text-[11px]">Entrada no Kardex</span>
                </div>

                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                  <span className="font-bold text-blue-800 block">3. Pedidos</span>
                  <span className="text-blue-600 text-[11px]">{orders.length} cadastrados</span>
                </div>

                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                  <span className="font-bold text-amber-800 block">4. Reserva</span>
                  <span className="text-amber-700 text-[11px]">Automática</span>
                </div>

                <div className="p-3 rounded-lg bg-purple-50 border border-purple-200">
                  <span className="font-bold text-purple-800 block">5. Picking</span>
                  <span className="text-purple-700 text-[11px]">Rota no galpão</span>
                </div>

                <div className="p-3 rounded-lg bg-cyan-50 border border-cyan-200">
                  <span className="font-bold text-cyan-800 block">6. Conferência</span>
                  <span className="text-cyan-700 text-[11px]">Validação</span>
                </div>

                <div className="p-3 rounded-lg bg-slate-900 text-white">
                  <span className="font-bold block">7. Expedição</span>
                  <span className="text-slate-300 text-[11px]">Baixa final</span>
                </div>
              </div>
            </div>

            {/* Alertas Operacionais e Movimentações Recentes */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center space-x-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span>Produtos que Precisam de Reposição (Estoque Crítico)</span>
                </h3>
                <div className="divide-y divide-slate-100 text-xs">
                  {dashboard.produtosCriticos.length === 0 ? (
                    <p className="text-slate-400 py-2">Nenhum produto em ponto de ruptura.</p>
                  ) : (
                    dashboard.produtosCriticos.map((p: any) => (
                      <div key={p.id} className="py-2 flex justify-between items-center">
                        <div>
                          <span className="font-semibold text-slate-800">{p.name}</span>
                          <span className="text-[11px] text-slate-400 block font-mono">SKU: {p.sku} • {p.location}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-amber-600">{p.currentStock} {p.unit}</span>
                          <span className="text-[10px] text-slate-400 block">Mínimo: {p.minStock}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center space-x-1.5">
                  <Clock className="w-4 h-4 text-purple-500" />
                  <span>Últimas Movimentações Auditadas (Kardex)</span>
                </h3>
                <div className="divide-y divide-slate-100 text-xs">
                  {dashboard.ultimasMovimentacoes.length === 0 ? (
                    <p className="text-slate-400 py-2">Nenhuma movimentação registrada.</p>
                  ) : (
                    dashboard.ultimasMovimentacoes.map((m: any) => (
                      <div key={m.id} className="py-2 flex justify-between items-center">
                        <div>
                          <span className="font-semibold text-slate-800">{m.productName}</span>
                          <span className="text-[11px] text-slate-400 block">{m.reason}</span>
                        </div>
                        <div className="text-right">
                          <span className={`font-bold ${m.type.startsWith('ENTRADA') ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {m.type.startsWith('ENTRADA') ? `+${m.quantity}` : `-${m.quantity}`}
                          </span>
                          <span className="text-[10px] text-slate-400 block">{new Date(m.createdAt).toLocaleTimeString('pt-BR')}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 2. PRODUTOS & SALDO REAL (ITENS 5, 8, 11, 12, 14) */}
        {/* ======================================================== */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-base font-bold text-slate-900">Catálogo & Estoque Físico</h2>
                <p className="text-xs text-slate-500">Saldo Físico, Reserva por Pedidos e Saldo Disponível.</p>
              </div>

              <button
                onClick={() => setIsProductModalOpen(true)}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Cadastrar Produto</span>
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="px-4 py-3">Produto / SKU</th>
                    <th className="px-4 py-3">Localização Física</th>
                    <th className="px-4 py-3">Preço Venda</th>
                    <th className="px-4 py-3">Estoque Físico</th>
                    <th className="px-4 py-3">Reservado</th>
                    <th className="px-4 py-3">Disponível</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        Nenhum produto cadastrado. Clique no botão acima para adicionar.
                      </td>
                    </tr>
                  ) : (
                    products.map(p => {
                      const available = p.currentStock - p.reservedStock;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <span className="font-bold text-slate-900 block">{p.name}</span>
                            <span className="text-[11px] text-slate-400 font-mono">SKU: {p.sku} • {p.unit}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-sm bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200">
                              <MapPin className="w-3 h-3 text-indigo-500" />
                              <span>{p.location}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-800">
                            R$ {p.sellingPrice.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-900 text-sm">
                            {p.currentStock} {p.unit}
                          </td>
                          <td className="px-4 py-3 text-amber-600 font-bold">
                            {p.reservedStock} {p.unit}
                          </td>
                          <td className="px-4 py-3 font-extrabold text-emerald-700 text-sm">
                            {available} {p.unit}
                          </td>
                          <td className="px-4 py-3">
                            {p.currentStock <= p.minStock ? (
                              <span className="text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-bold">
                                Estoque Baixo
                              </span>
                            ) : (
                              <span className="text-emerald-700 font-semibold">Regular</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 3. COMPRAS & RECEBIMENTO (ITENS 18, 19) */}
        {/* ======================================================== */}
        {activeTab === 'purchases' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-base font-bold text-slate-900">Ordens de Compra & Recebimento</h2>
                <p className="text-xs text-slate-500">Compras de fornecedores com entrada automática no estoque físico.</p>
              </div>

              <button
                onClick={() => setIsPurchaseModalOpen(true)}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nova Ordem de Compra</span>
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="px-4 py-3">Número / Data</th>
                    <th className="px-4 py-3">Fornecedor</th>
                    <th className="px-4 py-3">Itens Comprados</th>
                    <th className="px-4 py-3">Total (R$)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {purchases.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        Nenhuma ordem de compra registrada.
                      </td>
                    </tr>
                  ) : (
                    purchases.map(p => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-slate-900">{p.purchaseNumber}</span>
                          <span className="text-[11px] text-slate-400 block">{new Date(p.createdAt).toLocaleDateString('pt-BR')}</span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {p.supplierName}
                        </td>
                        <td className="px-4 py-3">
                          {p.items.map(i => `${i.quantityRequested}x ${i.productName}`).join(', ')}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          R$ {p.totalCost.toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-sm font-bold uppercase text-[10px] ${
                            p.status === 'FINALIZADA' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {p.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {p.status !== 'FINALIZADA' ? (
                            <button
                              onClick={() => { setSelectedPurchaseToReceive(p); setIsReceiveModalOpen(true); }}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-md"
                            >
                              Receber Mercadoria
                            </button>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Entrada Realizada</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 4. PEDIDOS DE VENDA & RESERVA (ITENS 24, 25, 26) */}
        {/* ======================================================== */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-base font-bold text-slate-900">Pedidos de Venda</h2>
                <p className="text-xs text-slate-500">Pedidos de clientes com reserva automática de estoque.</p>
              </div>

              <button
                onClick={() => setIsOrderModalOpen(true)}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Pedido de Venda</span>
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="px-4 py-3">Número / Data</th>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">Itens</th>
                    <th className="px-4 py-3">Valor Total</th>
                    <th className="px-4 py-3">Status Operacional</th>
                    <th className="px-4 py-3 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        Nenhum pedido de venda registrado.
                      </td>
                    </tr>
                  ) : (
                    orders.map(o => (
                      <tr key={o.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-slate-900">{o.orderNumber}</span>
                          <span className="text-[11px] text-slate-400 block">{new Date(o.createdAt).toLocaleDateString('pt-BR')}</span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {o.customerName}
                        </td>
                        <td className="px-4 py-3">
                          {o.items.map(i => `${i.quantityRequested}x ${i.productName}`).join(', ')}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          R$ {o.total.toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-sm font-bold uppercase text-[10px] ${
                            o.status === 'CONFIRMADO' ? 'bg-blue-100 text-blue-800' :
                            o.status === 'EM_SEPARACAO' ? 'bg-amber-100 text-amber-800' :
                            o.status === 'SEPARADO' ? 'bg-cyan-100 text-cyan-800' :
                            o.status === 'PRONTO_EXPEDICAO' ? 'bg-emerald-100 text-emerald-800' :
                            o.status === 'FINALIZADO' ? 'bg-slate-800 text-white' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {o.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {o.status === 'CONFIRMADO' && (
                            <button
                              onClick={() => { setActivePickingOrderId(o.id); setActiveTab('picking'); }}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-md"
                            >
                              Separar
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 5. SEPARAÇÃO (PICKING) — O DIFERENCIAL (ITENS 27, 50, 51) */}
        {/* ======================================================== */}
        {activeTab === 'picking' && (
          <div>
            {!activePickingOrder ? (
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex justify-between items-center">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Fila de Separação (Picking)</h2>
                    <p className="text-xs text-slate-500">Selecione o pedido para abrir a prancheta de coleta por corredor.</p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 text-xs">
                  {orders.filter(o => o.status === 'CONFIRMADO' || o.status === 'EM_SEPARACAO').length === 0 ? (
                    <div className="p-8 text-center text-slate-400">
                      Nenhum pedido na fila de separação no momento.
                    </div>
                  ) : (
                    orders
                      .filter(o => o.status === 'CONFIRMADO' || o.status === 'EM_SEPARACAO')
                      .map(o => (
                        <div key={o.id} className="p-4 flex justify-between items-center hover:bg-slate-50">
                          <div>
                            <span className="font-mono font-bold text-slate-900 text-sm">{o.orderNumber}</span>
                            <span className="font-semibold text-slate-700 ml-2">— {o.customerName}</span>
                            <span className="text-slate-400 block mt-0.5">{o.items.length} itens distintos a coletar</span>
                          </div>

                          <button
                            onClick={() => setActivePickingOrderId(o.id)}
                            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition flex items-center space-x-1.5"
                          >
                            <CheckSquare className="w-4 h-4" />
                            <span>Abrir Prancheta de Coleta</span>
                          </button>
                        </div>
                      ))
                  )}
                </div>
              </div>
            ) : (
              // PRANCHETA DE PICKING ATIVA
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-200">
                  <div>
                    <span className="font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded text-sm border border-emerald-200">
                      {activePickingOrder.orderNumber}
                    </span>
                    <span className="font-bold text-slate-900 ml-2 text-base">{activePickingOrder.customerName}</span>
                  </div>

                  <button
                    onClick={() => setActivePickingOrderId(null)}
                    className="text-xs border border-slate-300 px-3 py-1.5 rounded-lg text-slate-700 hover:bg-slate-50"
                  >
                    ← Voltar à Fila
                  </button>
                </div>

                <div className="space-y-3">
                  {activePickingOrder.items.map((item, idx) => {
                    const isPicked = item.quantitySeparated >= item.quantityRequested;
                    return (
                      <div
                        key={item.id}
                        className={`p-3.5 rounded-xl border flex justify-between items-center ${
                          isPicked ? 'bg-emerald-50/70 border-emerald-300' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-mono font-bold text-slate-400">#{idx + 1}</span>
                            <span className="font-bold text-slate-900 text-sm">{item.productName}</span>
                          </div>

                          <div className="inline-flex items-center space-x-1 mt-1 text-xs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                            <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                            <span>{item.location}</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <span className="font-extrabold text-slate-900 text-sm">
                            {item.quantityRequested} un
                          </span>

                          <button
                            onClick={() => handleToggleItemSeparated(activePickingOrder.id, item.id, item.quantitySeparated, item.quantityRequested)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                              isPicked
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-900 text-white hover:bg-slate-800'
                            }`}
                          >
                            {isPicked ? 'Coletado ✓' : 'Marcar Coleta'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {activePickingOrder.items.every(i => i.quantitySeparated >= i.quantityRequested) && (
                  <div className="pt-3 border-t border-slate-200 flex justify-end">
                    <button
                      onClick={() => { setActivePickingOrderId(null); setActiveTab('checking'); }}
                      className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-lg shadow-sm"
                    >
                      Separação Completa! Avançar para Conferência →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* 6. CONFERÊNCIA (ITEM 30) */}
        {/* ======================================================== */}
        {activeTab === 'checking' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Módulo de Conferência</h2>
              <p className="text-xs text-slate-500">Validação dos itens separados contra o pedido antes da liberação.</p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="divide-y divide-slate-100 text-xs">
                {orders.filter(o => o.status === 'SEPARADO').length === 0 ? (
                  <div className="p-8 text-center text-slate-400">
                    Nenhum pedido aguardando conferência no momento.
                  </div>
                ) : (
                  orders.filter(o => o.status === 'SEPARADO').map(o => (
                    <div key={o.id} className="p-4 flex justify-between items-center hover:bg-slate-50">
                      <div>
                        <span className="font-mono font-bold text-slate-900">{o.orderNumber}</span>
                        <span className="font-semibold text-slate-700 ml-2">— {o.customerName}</span>
                        <div className="text-slate-500 mt-1">
                          Itens conferidos: {o.items.map(i => `${i.quantitySeparated}x ${i.productName}`).join(', ')}
                        </div>
                      </div>

                      <button
                        onClick={() => handleApproveChecking(o.id)}
                        className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg transition"
                      >
                        Aprovar Conferência (Liberar p/ Expedição) →
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 7. EXPEDIÇÃO & BAIXA DEFINITIVA (ITEM 31) */}
        {/* ======================================================== */}
        {activeTab === 'shipping' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Expedição de Cargas</h2>
              <p className="text-xs text-slate-500">Despacho com volumes e baixa definitiva de estoque no Kardex.</p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="divide-y divide-slate-100 text-xs">
                {orders.filter(o => o.status === 'PRONTO_EXPEDICAO').length === 0 ? (
                  <div className="p-8 text-center text-slate-400">
                    Nenhum pedido pronto para expedição no momento.
                  </div>
                ) : (
                  orders.filter(o => o.status === 'PRONTO_EXPEDICAO').map(o => (
                    <div key={o.id} className="p-4 flex justify-between items-center hover:bg-slate-50">
                      <div>
                        <span className="font-mono font-bold text-slate-900">{o.orderNumber}</span>
                        <span className="font-semibold text-slate-700 ml-2">— {o.customerName}</span>
                        <div className="text-slate-500 mt-1">
                          Carga conferida e liberada • Total: R$ {o.total.toFixed(2)}
                        </div>
                      </div>

                      <button
                        onClick={() => { setSelectedOrderToDispatch(o); setIsDispatchModalOpen(true); }}
                        className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg transition flex items-center space-x-1.5"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Despachar Carga & Baixar Estoque</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 8. KARDEX & MOVIMENTAÇÕES AUDITÁVEIS (ITENS 13, 42) */}
        {/* ======================================================== */}
        {activeTab === 'movements' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Kardex de Movimentações Auditáveis</h2>
              <p className="text-xs text-slate-500">Rastreabilidade completa de todas as entradas, saídas e transferências.</p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="px-4 py-3">Data / Hora</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Produto</th>
                    <th className="px-4 py-3">Qtd</th>
                    <th className="px-4 py-3">Saldo Anterior ➔ Novo</th>
                    <th className="px-4 py-3">Doc / Motivo</th>
                    <th className="px-4 py-3">Operador</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movements.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        Nenhuma movimentação registrada.
                      </td>
                    </tr>
                  ) : (
                    movements.map(m => {
                      const isEntry = m.type.startsWith('ENTRADA');
                      return (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                            {new Date(m.createdAt).toLocaleString('pt-BR')}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-sm font-bold uppercase text-[10px] ${
                              isEntry ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {m.type}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900">{m.productName}</td>
                          <td className="px-4 py-3 font-bold text-sm">
                            {isEntry ? `+${m.quantity}` : `-${m.quantity}`}
                          </td>
                          <td className="px-4 py-3 font-mono">
                            {m.previousStock} ➔ <strong className="text-slate-900">{m.newStock}</strong>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-semibold text-slate-800">{m.documentNumber || '-'}</span>
                            <span className="text-[11px] text-slate-400 block">{m.reason}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-500">{m.userName}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 9. FORNECEDORES (ITEM 17) */}
        {/* ======================================================== */}
        {activeTab === 'suppliers' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-base font-bold text-slate-900">Fornecedores Cadastrados</h2>
                <p className="text-xs text-slate-500">Parceiros e origens de compras de mercadorias.</p>
              </div>

              <button
                onClick={() => setIsSupplierModalOpen(true)}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Fornecedor</span>
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="px-4 py-3">Nome Fantasia / Razão Social</th>
                    <th className="px-4 py-3">CNPJ</th>
                    <th className="px-4 py-3">Telefone</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Contato</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {suppliers.map(s => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-900">{s.tradeName}</span>
                        <span className="text-[11px] text-slate-400 block">{s.corporateName}</span>
                      </td>
                      <td className="px-4 py-3 font-mono">{s.cnpj}</td>
                      <td className="px-4 py-3">{s.phone}</td>
                      <td className="px-4 py-3">{s.email}</td>
                      <td className="px-4 py-3">{s.contactName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 10. CLIENTES (ITEM 21) */}
        {/* ======================================================== */}
        {activeTab === 'customers' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-base font-bold text-slate-900">Clientes & Lojistas</h2>
                <p className="text-xs text-slate-500">Destinatários dos pedidos de venda e entregas.</p>
              </div>

              <button
                onClick={() => setIsCustomerModalOpen(true)}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Cliente</span>
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="px-4 py-3">Nome do Cliente</th>
                    <th className="px-4 py-3">CNPJ / CPF</th>
                    <th className="px-4 py-3">Cidade / UF</th>
                    <th className="px-4 py-3">Tabela de Preço</th>
                    <th className="px-4 py-3">Limite de Crédito</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map(c => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-slate-900">{c.name}</td>
                      <td className="px-4 py-3 font-mono">{c.cnpjOrCpf}</td>
                      <td className="px-4 py-3">{c.city} - {c.state}</td>
                      <td className="px-4 py-3 font-semibold text-indigo-700">{c.priceTable}</td>
                      <td className="px-4 py-3 font-bold">R$ {c.creditLimit.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>

      {/* ======================================================== */}
      {/* MODAL: RECEBER COMPRA (ENTRADA AUTOMÁTICA EM ESTOQUE) */}
      {/* ======================================================== */}
      {isReceiveModalOpen && selectedPurchaseToReceive && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-900 text-base mb-2">
              Receber Mercadoria da Ordem {selectedPurchaseToReceive.purchaseNumber}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Ao confirmar, os itens entrarão automaticamente no estoque físico e serão registrados no Kardex.
            </p>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 text-xs space-y-1">
              <span className="font-semibold text-slate-700 block">Itens a serem recebidos:</span>
              {selectedPurchaseToReceive.items.map(i => (
                <div key={i.id} className="flex justify-between">
                  <span>{i.quantityRequested}x {i.productName}</span>
                  <span className="font-mono">R$ {i.totalCost.toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Número do Documento / Nota Fiscal (NF-e)
              </label>
              <input
                type="text"
                placeholder="Ex: NF-e 88392"
                value={receiveDocNumber}
                onChange={(e) => setReceiveDocNumber(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
              <button
                onClick={() => setIsReceiveModalOpen(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmReceivePurchase}
                className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md"
              >
                Confirmar Recebimento e Entrada
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: EXPEDIR PEDIDO (BAIXA FINAL DE ESTOQUE) */}
      {/* ======================================================== */}
      {isDispatchModalOpen && selectedOrderToDispatch && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-900 text-base mb-2">
              Despachar Pedido {selectedOrderToDispatch.orderNumber}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Informe os dados de expedição para concluir o despacho e dar baixa física no estoque.
            </p>

            <div className="space-y-3 mb-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Quantidade de Volumes *</label>
                <input
                  type="number"
                  min="1"
                  value={dispatchVolumeCount}
                  onChange={(e) => setDispatchVolumeCount(Number(e.target.value))}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Transportadora *</label>
                <input
                  type="text"
                  placeholder="Ex: Braspress / Rodonaves / Frota Própria"
                  value={dispatchCarrier}
                  onChange={(e) => setDispatchCarrier(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nome do Motorista / Placa</label>
                <input
                  type="text"
                  placeholder="Ex: Carlos - Placa ABC-1234"
                  value={dispatchDriver}
                  onChange={(e) => setDispatchDriver(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
              <button
                onClick={() => setIsDispatchModalOpen(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmDispatch}
                className="px-4 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-md"
              >
                Confirmar Expedição e Baixar Estoque
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: NOVA ORDEM DE COMPRA */}
      {/* ======================================================== */}
      {isPurchaseModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-900 text-base mb-3">Emitir Ordem de Compra</h3>

            <form onSubmit={handleCreatePurchase} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fornecedor *</label>
                <select
                  required
                  value={newPurchaseSupplierId}
                  onChange={(e) => setNewPurchaseSupplierId(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2 bg-white"
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.tradeName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Produto a Comprar *</label>
                <select
                  required
                  value={newPurchaseProductId}
                  onChange={(e) => setNewPurchaseProductId(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2 bg-white"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantidade *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newPurchaseQty}
                    onChange={(e) => setNewPurchaseQty(Number(e.target.value))}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Custo Unitário (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newPurchaseCost}
                    onChange={(e) => setNewPurchaseCost(Number(e.target.value))}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsPurchaseModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md"
                >
                  Emitir Compra
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: NOVO PEDIDO DE VENDA */}
      {/* ======================================================== */}
      {isOrderModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-900 text-base mb-3">Emitir Pedido de Venda</h3>

            <form onSubmit={handleCreateSalesOrder} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cliente *</label>
                <select
                  required
                  value={newOrderCustomerId}
                  onChange={(e) => setNewOrderCustomerId(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2 bg-white"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Produto *</label>
                <select
                  required
                  value={newOrderProductId}
                  onChange={(e) => setNewOrderProductId(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2 bg-white"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (Disp: {p.currentStock - p.reservedStock})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantidade *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newOrderQty}
                    onChange={(e) => setNewOrderQty(Number(e.target.value))}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Prioridade</label>
                  <select
                    value={newOrderPriority}
                    onChange={(e) => setNewOrderPriority(e.target.value as any)}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2 bg-white"
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="ALTA">Alta</option>
                    <option value="URGENTE">Urgente</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsOrderModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-md"
                >
                  Confirmar e Reservar Estoque
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: NOVO PRODUTO */}
      {/* ======================================================== */}
      {isProductModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-900 text-base mb-3">Cadastrar Novo Produto</h3>

            <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nome do Produto *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Óleo de Soja 900ml (Caixa c/ 20)"
                  value={newProductData.name}
                  onChange={(e) => setNewProductData({ ...newProductData, name: e.target.value })}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    placeholder="OLE-SOJ-CX20"
                    value={newProductData.sku}
                    onChange={(e) => setNewProductData({ ...newProductData, sku: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Código de Barras</label>
                  <input
                    type="text"
                    placeholder="7890000000000"
                    value={newProductData.barcode}
                    onChange={(e) => setNewProductData({ ...newProductData, barcode: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-indigo-700 mb-1">Localização no Galpão (Rua/Prateleira) *</label>
                <input
                  type="text"
                  required
                  placeholder="Corredor A → Prateleira 03 → Posição 07"
                  value={newProductData.location}
                  onChange={(e) => setNewProductData({ ...newProductData, location: e.target.value })}
                  className="w-full text-sm border border-indigo-300 bg-indigo-50/50 rounded-lg p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Preço Custo (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newProductData.costPrice}
                    onChange={(e) => setNewProductData({ ...newProductData, costPrice: Number(e.target.value) })}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Preço Venda (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newProductData.sellingPrice}
                    onChange={(e) => setNewProductData({ ...newProductData, sellingPrice: Number(e.target.value) })}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Estoque Inicial</label>
                  <input
                    type="number"
                    value={newProductData.currentStock}
                    onChange={(e) => setNewProductData({ ...newProductData, currentStock: Number(e.target.value) })}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Estoque Mínimo</label>
                  <input
                    type="number"
                    value={newProductData.minStock}
                    onChange={(e) => setNewProductData({ ...newProductData, minStock: Number(e.target.value) })}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-md"
                >
                  Cadastrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: NOVO FORNECEDOR */}
      {/* ======================================================== */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-900 text-base mb-3">Cadastrar Fornecedor</h3>

            <form onSubmit={handleCreateSupplier} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Razão Social *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Cerealista Sul Ltda"
                  value={newSupplierData.corporateName}
                  onChange={(e) => setNewSupplierData({ ...newSupplierData, corporateName: e.target.value })}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nome Fantasia *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Cerealista Sul"
                  value={newSupplierData.tradeName}
                  onChange={(e) => setNewSupplierData({ ...newSupplierData, tradeName: e.target.value })}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">CNPJ *</label>
                  <input
                    type="text"
                    required
                    placeholder="00.000.000/0001-00"
                    value={newSupplierData.cnpj}
                    onChange={(e) => setNewSupplierData({ ...newSupplierData, cnpj: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Telefone</label>
                  <input
                    type="text"
                    placeholder="(11) 9999-9999"
                    value={newSupplierData.phone}
                    onChange={(e) => setNewSupplierData({ ...newSupplierData, phone: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  placeholder="pedidos@fornecedor.com.br"
                  value={newSupplierData.email}
                  onChange={(e) => setNewSupplierData({ ...newSupplierData, email: e.target.value })}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-md"
                >
                  Salvar Fornecedor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: NOVO CLIENTE */}
      {/* ======================================================== */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-900 text-base mb-3">Cadastrar Cliente / Lojista</h3>

            <form onSubmit={handleCreateCustomer} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nome / Razão Social *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Mercado Bela Vista"
                  value={newCustomerData.name}
                  onChange={(e) => setNewCustomerData({ ...newCustomerData, name: e.target.value })}
                  className="w-full text-sm border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">CNPJ ou CPF *</label>
                  <input
                    type="text"
                    required
                    placeholder="00.000.000/0001-00"
                    value={newCustomerData.cnpjOrCpf}
                    onChange={(e) => setNewCustomerData({ ...newCustomerData, cnpjOrCpf: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Telefone</label>
                  <input
                    type="text"
                    placeholder="(11) 98888-7777"
                    value={newCustomerData.phone}
                    onChange={(e) => setNewCustomerData({ ...newCustomerData, phone: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cidade</label>
                  <input
                    type="text"
                    placeholder="São Paulo"
                    value={newCustomerData.city}
                    onChange={(e) => setNewCustomerData({ ...newCustomerData, city: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tabela de Preço</label>
                  <select
                    value={newCustomerData.priceTable}
                    onChange={(e) => setNewCustomerData({ ...newCustomerData, priceTable: e.target.value as any })}
                    className="w-full text-sm border border-slate-300 rounded-lg p-2 bg-white"
                  >
                    <option value="VAREJO">Varejo</option>
                    <option value="ATACADO">Atacado</option>
                    <option value="DISTRIBUIDOR">Distribuidor</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCustomerModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-md"
                >
                  Salvar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default function TenantAppPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="flex items-center space-x-2 text-slate-600">
            <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
            <span>Carregando portal operacional...</span>
          </div>
        </div>
      }
    >
      <TenantAppContent />
    </Suspense>
  );
}
