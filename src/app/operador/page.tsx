'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { 
  ScanLine, 
  Package, 
  ClipboardList, 
  AlertTriangle, 
  LogOut, 
  CheckCircle2, 
  XCircle, 
  Warehouse, 
  Camera, 
  Search, 
  ArrowRight, 
  Boxes, 
  TrendingUp, 
  Check, 
  RefreshCw, 
  Inbox, 
  Smartphone, 
  MapPin, 
  Barcode, 
  ShieldAlert,
  ChevronRight,
  Target,
  UploadCloud
} from 'lucide-react';
import { OmniStockLogo } from '@/components/common/OmniStockLogo';
import { MobileBarcodeScanner } from '@/components/mobile/MobileBarcodeScanner';
import { MobileInventoryCard } from '@/components/mobile/MobileInventoryCard';
import { mobileFeedback } from '@/lib/mobile/audio';

export default function MobileOperatorHub() {
  const router = useRouter();

  // Estado de Autenticação e Operador
  const [user, setUser] = useState<any>(null);
  const [org, setOrg] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Aba selecionada: 'scanner' (Pilar 1) | 'picking' (Pilar 2) | 'inventario' (Pilar 3) | 'recebimento' (Pilar 4) | 'avaria' (Pilar 5)
  const [activeTab, setActiveTab] = useState<'scanner' | 'picking' | 'inventario' | 'recebimento' | 'avaria'>('scanner');

  // Scanner Modal
  const [scannerOpen, setScannerOpen] = useState<boolean>(false);
  const [scannerAction, setScannerAction] = useState<'search' | 'picking' | 'inventory' | 'avaria'>('search');

  // Pilar 1: Consulta de Produto
  const [searchCode, setSearchCode] = useState<string>('');
  const [scannedProductData, setScannedProductData] = useState<any>(null);
  const [searchingProduct, setSearchingProduct] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Pilar 2: Separação (Picking)
  const [pickingTasks, setPickingTasks] = useState<any[]>([]);
  const [activePickingTask, setActivePickingTask] = useState<any>(null);
  const [pickingLoading, setPickingLoading] = useState<boolean>(false);

  // Pilar 3: Inventário
  const [inventorySubTab, setInventorySubTab] = useState<'direto' | 'sessoes'>('direto');
  const [inventorySessions, setInventorySessions] = useState<any[]>([]);
  const [activeInventorySession, setActiveInventorySession] = useState<any>(null);
  const [inventoryCountInput, setInventoryCountInput] = useState<{ [itemId: string]: string }>({});

  // Pilar 4: Recebimento na Doca
  const [receiptOrders, setReceiptOrders] = useState<any[]>([]);
  const [activeReceiptOrder, setActiveReceiptOrder] = useState<any>(null);

  // Pilar 5: Registrar Avaria com Foto
  const [avariaProductCode, setAvariaProductCode] = useState<string>('');
  const [avariaProduct, setAvariaProduct] = useState<any>(null);
  const [avariaQtd, setAvariaQtd] = useState<string>('1');
  const [avariaWarehouseId, setAvariaWarehouseId] = useState<string>('');
  const [avariaMotivo, setAvariaMotivo] = useState<string>('Quebra no manuseio/transporte');
  const [avariaObs, setAvariaObs] = useState<string>('');
  const [avariaPhotoBase64, setAvariaPhotoBase64] = useState<string | null>(null);
  const [avariaSubmitting, setAvariaSubmitting] = useState<boolean>(false);
  const [avariaSuccessMsg, setAvariaSuccessMsg] = useState<string | null>(null);
  const [warehousesList, setWarehousesList] = useState<any[]>([]);

  // Carrega sessão e métricas
  useEffect(() => {
    loadOperatorData();
    loadWarehouses();
  }, []);

  async function loadOperatorData() {
    setLoading(true);
    try {
      const res = await fetch('/api/mobile/stats');
      if (res.status === 401) {
        router.push('/operador/login');
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setOrg(data.organization);
        setStats(data.stats);
      }
    } catch {
      // Falha de rede
    } finally {
      setLoading(false);
    }
  }

  async function loadWarehouses() {
    try {
      const res = await fetch('/api/depositos');
      if (res.ok) {
        const data = await res.json();
        const list = data.warehouses || (Array.isArray(data) ? data : []);
        setWarehousesList(list);
        if (list.length > 0) {
          setAvariaWarehouseId(list[0].id);
        }
      }
    } catch {}
  }

  const isDemoOperator = Boolean(
    user?.email?.endsWith('@distribuidora.com.br') ||
    org?.cnpj === '00.000.000/0001-91' ||
    (typeof window !== 'undefined' && localStorage.getItem('omnistock_demo_mode') === 'true')
  );

  // Deslogar operador
  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    if (typeof window !== 'undefined') {
      localStorage.removeItem('omnistock_demo_mode');
    }
    if (isDemoOperator) {
      window.location.href = '/';
      return;
    }
    router.push('/operador/login');
  }

  async function handleExitToLanding() {
    await fetch('/api/auth/logout', { method: 'POST' });
    if (typeof window !== 'undefined') {
      localStorage.removeItem('omnistock_demo_mode');
    }
    window.location.href = '/';
  }

  // --- PILAR 1: BUSCA DE PRODUTO POR CÓDIGO ---
  async function searchProductByCode(codeToSearch: string) {
    if (!codeToSearch.trim()) return;
    setSearchingProduct(true);
    setSearchError(null);
    setScannedProductData(null);

    try {
      const res = await fetch(`/api/mobile/scanner?code=${encodeURIComponent(codeToSearch.trim())}`);
      const data = await res.json();

      if (!res.ok || !data.found) {
        mobileFeedback.playError();
        setSearchError(data.message || 'Produto não encontrado para este código');
        return;
      }

      mobileFeedback.playSuccess();
      setScannedProductData(data);
    } catch {
      mobileFeedback.playError();
      setSearchError('Erro ao consultar produto no estoque');
    } finally {
      setSearchingProduct(false);
    }
  }

  // --- PILAR 2: SEPARAÇÃO (PICKING) ---
  async function loadPickingTasks() {
    setPickingLoading(true);
    try {
      const res = await fetch('/api/separacao');
      if (res.ok) {
        const data = await res.json();
        // Filtra tarefas em aberto
        const tasks = Array.isArray(data) ? data : data.tasks || [];
        setPickingTasks(tasks.filter((t: any) => t.status === 'AGUARDANDO' || t.status === 'EM_SEPARACAO'));
      }
    } catch {} finally {
      setPickingLoading(false);
    }
  }

  async function startPicking(taskId: string) {
    try {
      await fetch(`/api/separacao/${taskId}/iniciar`, { method: 'POST' });
      const res = await fetch(`/api/separacao/${taskId}`);
      if (res.ok) {
        const data = await res.json();
        setActivePickingTask(data);
      }
    } catch {}
  }

  async function pickItem(itemId: string, requestedQtd: number) {
    if (!activePickingTask) return;
    try {
      const res = await fetch(`/api/separacao/${activePickingTask.id}/item`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: itemId,
          picked_quantity: requestedQtd,
        }),
      });

      if (res.ok) {
        mobileFeedback.playSuccess();
        // Recarrega tarefa
        const tRes = await fetch(`/api/separacao/${activePickingTask.id}`);
        if (tRes.ok) {
          const updated = await tRes.json();
          setActivePickingTask(updated);
        }
      } else {
        mobileFeedback.playError();
      }
    } catch {
      mobileFeedback.playError();
    }
  }

  async function finishPicking() {
    if (!activePickingTask) return;
    try {
      const res = await fetch(`/api/separacao/${activePickingTask.id}/concluir`, { method: 'POST' });
      if (res.ok) {
        mobileFeedback.playSuccess();
        setActivePickingTask(null);
        loadPickingTasks();
        loadOperatorData();
      }
    } catch {}
  }

  // --- PILAR 3: INVENTÁRIO ---
  async function loadInventorySessions() {
    try {
      const res = await fetch('/api/inventario');
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.sessions || [];
        setInventorySessions(list.filter((s: any) => s.status === 'EM_CONTAGEM' || s.status === 'RASCUNHO'));
      }
    } catch {}
  }

  async function openInventorySession(id: string) {
    try {
      const res = await fetch(`/api/inventario/${id}`);
      if (res.ok) {
        const data = await res.json();
        setActiveInventorySession(data);
      }
    } catch {}
  }

  async function submitInventoryCount(itemId: string) {
    const qtdStr = inventoryCountInput[itemId];
    const qtd = Number(qtdStr);
    if (isNaN(qtd) || qtd < 0 || !activeInventorySession) return;

    try {
      const res = await fetch(`/api/inventario/${activeInventorySession.id}/contagem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: itemId,
          quantidade_contada: qtd,
        }),
      });

      if (res.ok) {
        mobileFeedback.playSuccess();
        openInventorySession(activeInventorySession.id);
      } else {
        mobileFeedback.playError();
      }
    } catch {
      mobileFeedback.playError();
    }
  }

  // --- PILAR 4: RECEBIMENTO NA DOCA ---
  async function loadReceiptOrders() {
    try {
      const res = await fetch('/api/compras');
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.orders || [];
        setReceiptOrders(list.filter((o: any) => o.status === 'APROVADO' || o.status === 'PEDIDO_ENVIADO' || o.status === 'RECEBIMENTO_PARCIAL'));
      }
    } catch {}
  }

  // --- PILAR 5: REGISTRO DE AVARIA COM FOTO ---
  async function handleAvariaProductLookup(code: string) {
    try {
      const res = await fetch(`/api/mobile/scanner?code=${encodeURIComponent(code)}`);
      const data = await res.json();
      if (res.ok && data.found) {
        mobileFeedback.playSuccess();
        setAvariaProduct(data.product);
      } else {
        mobileFeedback.playError();
        alert('Produto não localizado para o código digitado/bipado.');
      }
    } catch {
      mobileFeedback.playError();
    }
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvariaPhotoBase64(reader.result as string);
        mobileFeedback.playSuccess();
      };
      reader.readAsDataURL(file);
    }
  }

  async function handleSaveAvaria(e: React.FormEvent) {
    e.preventDefault();
    if (!avariaProduct || !avariaWarehouseId) {
      alert('Selecione o produto e o depósito.');
      return;
    }

    setAvariaSubmitting(true);
    setAvariaSuccessMsg(null);

    try {
      const res = await fetch('/api/mobile/avaria', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: avariaProduct.id,
          warehouse_id: avariaWarehouseId,
          quantidade: Number(avariaQtd),
          motivo: avariaMotivo,
          observacao: avariaObs,
          foto_base64: avariaPhotoBase64,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erro ao registrar avaria');
      }

      mobileFeedback.playSuccess();
      setAvariaSuccessMsg('Avaria registrada com sucesso! Estoque abatido.');
      // Limpa formulário
      setAvariaProduct(null);
      setAvariaProductCode('');
      setAvariaQtd('1');
      setAvariaObs('');
      setAvariaPhotoBase64(null);
    } catch (err: any) {
      mobileFeedback.playError();
      alert(err.message || 'Erro ao registrar avaria');
    } finally {
      setAvariaSubmitting(false);
    }
  }

  // Callback ao bipar pelo scanner de câmera
  function handleScannerResult(code: string) {
    if (scannerAction === 'search') {
      setSearchCode(code);
      searchProductByCode(code);
    } else if (scannerAction === 'avaria') {
      setAvariaProductCode(code);
      handleAvariaProductLookup(code);
    } else if (scannerAction === 'picking' && activePickingTask) {
      // Tenta achar o item correspondente
      const matchItem = activePickingTask.items?.find((item: any) => {
        return item.product_sku?.toLowerCase() === code.toLowerCase() ||
               item.codigo_barras?.toLowerCase() === code.toLowerCase();
      });
      if (matchItem) {
        pickItem(matchItem.id, matchItem.requested_quantity);
      } else {
        mobileFeedback.playError();
        alert(`Código "${code}" não pertence a esta tarefa de separação.`);
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#081320] flex items-center justify-center text-slate-300 font-sans">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-[#FF5F15] animate-spin" />
          <span className="text-xs font-bold tracking-wide">Carregando Coletor Móvel...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#081320] text-slate-100 flex flex-col font-sans selection:bg-[#FF5F15] pb-24">
      {/* Top Bar Operacional Móvel */}
      <header className="sticky top-0 z-40 bg-[#0B1B2D]/95 backdrop-blur-md border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FF5F15]/15 border border-[#FF5F15]/30 flex items-center justify-center text-[#FF7A38]">
            <ScanLine className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-white leading-tight">
              {user?.nome || 'Operador'}
            </h1>
            <p className="text-[11px] text-slate-400 font-medium">
              {org?.nome_fantasia || 'Distribuidora'} • {user?.cargo || 'Chão de Galpão'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isDemoOperator && (
            <button
              onClick={handleExitToLanding}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-orange-500/20 text-[#FF7A38] border border-orange-500/40 text-xs font-bold hover:bg-orange-500/30 transition cursor-pointer"
              title="Encerrar teste e voltar ao início"
            >
              <span>Voltar ao Início</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={handleLogout}
            title="Sair do Coletor"
            className="p-2 rounded-xl bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-700 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 p-4 max-w-lg mx-auto w-full space-y-4">
        {/* PILAR 7: Card de Produtividade do Colaborador (Gamificação) */}
        <div className="bg-gradient-to-r from-[#0B1B2D] to-[#122842] border border-slate-700/80 rounded-2xl p-4 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF7A38]">
              <Target className="w-4 h-4 text-[#FF5F15]" />
              Minhas Metas Hoje
            </span>
            <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              {stats?.accuracy_rate || 99.8}% Acurácia
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-[#081320]/60 border border-slate-800">
              <div className="text-xl font-black text-white">{stats?.items_picked_today || 0}</div>
              <div className="text-[10px] text-slate-400 font-semibold uppercase">Itens Bipados</div>
            </div>

            <div className="p-2.5 rounded-xl bg-[#081320]/60 border border-slate-800">
              <div className="text-xl font-black text-emerald-400">{stats?.orders_completed_today || 0}</div>
              <div className="text-[10px] text-slate-400 font-semibold uppercase">Pedidos Prontos</div>
            </div>

            <div className="p-2.5 rounded-xl bg-[#081320]/60 border border-slate-800">
              <div className="text-xl font-black text-[#FF5F15]">{stats?.orders_in_progress || 0}</div>
              <div className="text-[10px] text-slate-400 font-semibold uppercase">Em Andamento</div>
            </div>
          </div>
        </div>

        {/* --- PILAR 1: CONSULTA RÁPIDA DE PRODUTO / SCANNER --- */}
        {activeTab === 'scanner' && (
          <div className="space-y-4">
            {/* Botão Gigante da Câmera */}
            <button
              onClick={() => {
                setScannerAction('search');
                setScannerOpen(true);
              }}
              className="w-full py-5 px-6 rounded-2xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] text-white font-black text-base shadow-xl shadow-orange-500/25 flex items-center justify-center gap-3 transition active:scale-98 cursor-pointer"
            >
              <Camera className="w-7 h-7" />
              <span>APONTAR CÂMERA / BIPAR PRODUTO</span>
            </button>

            {/* Input Manual / Bluetooth Barcode */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                searchProductByCode(searchCode);
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Barcode className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value)}
                  placeholder="Digitar código de barras ou SKU..."
                  className="w-full pl-10 pr-3.5 py-3 bg-[#0B1B2D] border border-slate-700 rounded-xl text-white text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#FF5F15]"
                />
              </div>
              <button
                type="submit"
                disabled={searchingProduct || !searchCode.trim()}
                className="px-4 py-3 bg-slate-800 hover:bg-[#FF5F15] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <Search className="w-4 h-4" />
                <span>Buscar</span>
              </button>
            </form>

            {searchError && (
              <div className="p-3.5 rounded-xl bg-red-950/30 border border-red-800 text-red-200 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{searchError}</span>
              </div>
            )}

            {/* Raio-X do Produto Encontrado */}
            {scannedProductData && (
              <div className="bg-[#0B1B2D] border border-slate-700 rounded-2xl p-4 space-y-4 shadow-xl animate-in fade-in duration-200">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-[#FF7A38] uppercase tracking-wider">
                      {scannedProductData.category_nome || 'Produto'}
                    </span>
                    <h2 className="text-lg font-bold text-white mt-0.5 leading-tight">
                      {scannedProductData.product.nome}
                    </h2>
                    <div className="flex items-center gap-2 mt-1 text-xs text-slate-400 font-mono">
                      <span>SKU: {scannedProductData.product.sku}</span>
                      {scannedProductData.product.codigo_barras && (
                        <span>• EAN: {scannedProductData.product.codigo_barras}</span>
                      )}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
                    {scannedProductData.product.unidade}
                  </span>
                </div>

                {/* Saldos Totais */}
                <div className="grid grid-cols-3 gap-2 bg-[#081320] p-3 rounded-xl border border-slate-800 text-center">
                  <div>
                    <div className="text-base font-extrabold text-white">
                      {scannedProductData.total_quantity}
                    </div>
                    <div className="text-[10px] text-slate-400">Total Físico</div>
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-amber-400">
                      {scannedProductData.total_reserved}
                    </div>
                    <div className="text-[10px] text-slate-400">Reservado</div>
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-emerald-400">
                      {scannedProductData.total_available}
                    </div>
                    <div className="text-[10px] text-slate-400">Disponível</div>
                  </div>
                </div>

                {/* Localização Física Exata no Galpão */}
                <div>
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#FF5F15]" />
                    <span>Onde está guardado (Endereçamento)</span>
                  </h3>
                  <div className="space-y-2">
                    {scannedProductData.balances.length > 0 ? (
                      scannedProductData.balances.map((bal: any) => (
                        <div
                          key={bal.id}
                          className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-bold text-white flex items-center gap-1.5">
                              <Warehouse className="w-3.5 h-3.5 text-blue-400" />
                              <span>{bal.warehouse_nome}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              Endereço: <strong className="text-white font-mono">{bal.location_codigo}</strong> ({bal.location_nome})
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-black text-emerald-400">
                              {bal.available_quantity} {scannedProductData.product.unidade}
                            </span>
                            <div className="text-[10px] text-slate-500">Saldo no local</div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-3 rounded-xl bg-slate-900 text-xs text-slate-400 text-center">
                        Nenhum saldo registrado em posições deste produto.
                      </div>
                    )}
                  </div>
                </div>

                {/* Botão Rápido de Ação */}
                <button
                  onClick={() => {
                    setAvariaProduct(scannedProductData.product);
                    setAvariaProductCode(scannedProductData.product.sku);
                    setActiveTab('avaria');
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 hover:bg-amber-500/20 text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Apontar Avaria deste Produto</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* --- PILAR 2: SEPARAÇÃO DE PEDIDOS (PICKING GUIADO) --- */}
        {activeTab === 'picking' && (
          <div className="space-y-4">
            {!activePickingTask ? (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Boxes className="w-4 h-4 text-[#FF5F15]" />
                    <span>Fila de Pedidos para Separação</span>
                  </h2>
                  <button
                    onClick={loadPickingTasks}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2.5">
                  {pickingTasks.length === 0 ? (
                    <div className="p-8 text-center bg-[#0B1B2D] border border-slate-800 rounded-2xl">
                      <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                      <div className="text-sm font-bold text-white">Nenhum pedido pendente!</div>
                      <p className="text-xs text-slate-400 mt-1">Todos os pedidos estão separados.</p>
                      <button
                        onClick={loadPickingTasks}
                        className="mt-4 px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold"
                      >
                        Atualizar Fila
                      </button>
                    </div>
                  ) : (
                    pickingTasks.map((task) => (
                      <div
                        key={task.id}
                        className="bg-[#0B1B2D] border border-slate-800 rounded-2xl p-4 flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">Pedido #{task.sales_order_id?.substring(0, 8)}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              task.priority === 'URGENTE'
                                ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                : 'bg-blue-500/10 text-blue-400'
                            }`}>
                              {task.priority || 'NORMAL'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">
                            Status: <strong className="text-amber-400">{task.status}</strong>
                          </p>
                        </div>
                        <button
                          onClick={() => startPicking(task.id)}
                          className="px-4 py-2.5 bg-gradient-to-r from-[#FF5F15] to-[#EA580C] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
                        >
                          <span>Iniciar</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              /* Modo Execução Passo a Passo do Pedido */
              <div className="bg-[#0B1B2D] border border-slate-700 rounded-2xl p-4 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div>
                    <span className="text-[10px] font-bold text-[#FF7A38] uppercase">Separando Pedido</span>
                    <h2 className="text-base font-black text-white">
                      #{activePickingTask.sales_order_id?.substring(0, 8)}
                    </h2>
                  </div>
                  <button
                    onClick={() => setActivePickingTask(null)}
                    className="text-xs font-bold text-slate-400 hover:text-white"
                  >
                    Voltar à Fila
                  </button>
                </div>

                {/* Itens do Pedido */}
                <div className="space-y-3">
                  {activePickingTask.items?.map((item: any, idx: number) => {
                    const isDone = item.status === 'SEPARADO' || (item.picked_quantity >= item.requested_quantity);
                    return (
                      <div
                        key={item.id}
                        className={`p-3.5 rounded-xl border ${
                          isDone
                            ? 'bg-emerald-950/20 border-emerald-800/40'
                            : 'bg-[#081320] border-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="text-[10px] font-bold text-slate-400">Item #{idx + 1}</span>
                            <div className="text-xs font-bold text-white">{item.product_nome || item.product_id}</div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              Localização: <strong className="text-amber-300 font-mono">{item.location_codigo || 'Rua A-01'}</strong>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-black text-white">
                              {item.picked_quantity || 0} / {item.requested_quantity}
                            </span>
                            <div className="text-[10px] text-slate-500">Separado</div>
                          </div>
                        </div>

                        {!isDone && (
                          <div className="mt-3 flex gap-2">
                            <button
                              onClick={() => {
                                setScannerAction('picking');
                                setScannerOpen(true);
                              }}
                              className="flex-1 py-2 bg-[#FF5F15] hover:bg-[#EA580C] text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>Bipar Item</span>
                            </button>
                            <button
                              onClick={() => pickItem(item.id, item.requested_quantity)}
                              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold"
                            >
                              Confirmar Manual
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Botão Concluir Separação */}
                <button
                  onClick={finishPicking}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Concluir e Enviar para Conferência</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* --- PILAR 3: INVENTÁRIO ROTATIVO & DIRETO PELO CELULAR --- */}
        {activeTab === 'inventario' && (
          <div className="space-y-4">
            {/* Seletor de Modo: Contagem Direta Sem Papel vs Sessões Formais */}
            <div className="flex bg-[#081320] p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setInventorySubTab('direto')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 ${
                  inventorySubTab === 'direto'
                    ? 'bg-[#FF5F15] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Contagem Ágil (Sem Papel)</span>
              </button>
              <button
                onClick={() => setInventorySubTab('sessoes')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 ${
                  inventorySubTab === 'sessoes'
                    ? 'bg-[#FF5F15] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Sessões Formais ({inventorySessions.length})</span>
              </button>
            </div>

            {inventorySubTab === 'direto' ? (
              <MobileInventoryCard onCountSuccess={loadOperatorData} />
            ) : !activeInventorySession ? (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <ClipboardList className="w-4 h-4 text-[#FF5F15]" />
                    <span>Contagens de Inventário Ativas</span>
                  </h2>
                  <button
                    onClick={loadInventorySessions}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2.5">
                  {inventorySessions.length === 0 ? (
                    <div className="p-8 text-center bg-[#0B1B2D] border border-slate-800 rounded-2xl">
                      <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                      <div className="text-sm font-bold text-white">Nenhum inventário formal aberto</div>
                      <p className="text-xs text-slate-400 mt-1">
                        Use a aba &quot;Contagem Ágil&quot; para bipar qualquer produto na hora sem precisar de sessão prévia.
                      </p>
                    </div>
                  ) : (
                    inventorySessions.map((session) => (
                      <div
                        key={session.id}
                        className="bg-[#0B1B2D] border border-slate-800 rounded-2xl p-4 flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{session.nome}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Status: <strong className="text-amber-400">{session.status}</strong>
                          </div>
                        </div>
                        <button
                          onClick={() => openInventorySession(session.id)}
                          className="px-4 py-2.5 bg-[#FF5F15] hover:bg-[#EA580C] text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                        >
                          <span>Contar</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-[#0B1B2D] border border-slate-700 rounded-2xl p-4 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div>
                    <span className="text-[10px] font-bold text-[#FF7A38] uppercase">Contagem de Estoque</span>
                    <h2 className="text-base font-black text-white">{activeInventorySession.nome}</h2>
                  </div>
                  <button
                    onClick={() => setActiveInventorySession(null)}
                    className="text-xs font-bold text-slate-400 hover:text-white"
                  >
                    Voltar
                  </button>
                </div>

                <div className="space-y-3">
                  {activeInventorySession.items?.map((item: any) => (
                    <div key={item.id} className="p-3.5 rounded-xl bg-[#081320] border border-slate-800 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-xs font-bold text-white">{item.product_nome || item.product_id}</div>
                          <div className="text-[11px] text-slate-400">Local: {item.location_codigo || 'Galpão'}</div>
                        </div>
                        {item.status_contagem === 'CONTADO' && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-bold">
                            Contado: {item.quantidade_contada}
                          </span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="Qtd contada"
                          value={inventoryCountInput[item.id] || ''}
                          onChange={(e) => setInventoryCountInput({ ...inventoryCountInput, [item.id]: e.target.value })}
                          className="w-28 px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs font-mono"
                        />
                        <button
                          onClick={() => submitInventoryCount(item.id)}
                          className="flex-1 py-2 bg-[#FF5F15] hover:bg-[#EA580C] text-white rounded-lg text-xs font-bold"
                        >
                          Salvar Contagem
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* --- PILAR 4: RECEBIMENTO NA DOCA --- */}
        {activeTab === 'recebimento' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Inbox className="w-4 h-4 text-[#FF5F15]" />
                <span>Recebimento & Doca de Entrada</span>
              </h2>
              <button
                onClick={loadReceiptOrders}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {receiptOrders.length === 0 ? (
                <div className="p-8 text-center bg-[#0B1B2D] border border-slate-800 rounded-2xl">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                  <div className="text-sm font-bold text-white">Nenhum caminhão aguardando</div>
                  <p className="text-xs text-slate-400 mt-1">Nenhum pedido de compra pendente na doca.</p>
                </div>
              ) : (
                receiptOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-[#0B1B2D] border border-slate-800 rounded-2xl p-4 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">Ordem #{order.order_number}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Status: <strong className="text-amber-400">{order.status}</strong>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        router.push(`/recebimento/${order.id}`);
                      }}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold"
                    >
                      Conferir Carga
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* --- PILAR 5: REGISTRAR AVARIA COM FOTO --- */}
        {activeTab === 'avaria' && (
          <div className="bg-[#0B1B2D] border border-slate-700 rounded-2xl p-4 space-y-4 shadow-xl">
            <div className="pb-3 border-b border-slate-800">
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                Controle de Qualidade & Perdas
              </span>
              <h2 className="text-base font-extrabold text-white mt-0.5">
                Registrar Avaria de Produto
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Tire foto da mercadoria danificada para abater do saldo vendível com auditoria.
              </p>
            </div>

            {avariaSuccessMsg && (
              <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{avariaSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveAvaria} className="space-y-4">
              {/* Seleção do Produto por Bipagem ou Busca */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  1. Produto Danificado (Bipe ou Busque)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={avariaProductCode}
                    onChange={(e) => setAvariaProductCode(e.target.value)}
                    placeholder="Código de barras ou SKU..."
                    className="flex-1 px-3 py-2.5 bg-[#081320] border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:border-[#FF5F15]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setScannerAction('avaria');
                      setScannerOpen(true);
                    }}
                    className="px-3 py-2.5 bg-[#FF5F15] text-white rounded-xl text-xs font-bold flex items-center gap-1"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Bipar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAvariaProductLookup(avariaProductCode)}
                    className="px-3 py-2.5 bg-slate-800 text-white rounded-xl text-xs font-bold"
                  >
                    Buscar
                  </button>
                </div>

                {avariaProduct && (
                  <div className="mt-2 p-2.5 rounded-xl bg-slate-900 border border-emerald-800/40 text-xs text-emerald-300 flex items-center justify-between">
                    <span><strong>Produto:</strong> {avariaProduct.nome} ({avariaProduct.sku})</span>
                    <Check className="w-4 h-4 text-emerald-400" />
                  </div>
                )}
              </div>

              {/* Quantidade e Galpão */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    2. Qtd Avariada
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={avariaQtd}
                    onChange={(e) => setAvariaQtd(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#081320] border border-slate-700 rounded-xl text-white text-xs font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    3. Depósito
                  </label>
                  <select
                    value={avariaWarehouseId}
                    onChange={(e) => setAvariaWarehouseId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#081320] border border-slate-700 rounded-xl text-white text-xs"
                    required
                  >
                    {(Array.isArray(warehousesList) ? warehousesList : []).map((wh) => (
                      <option key={wh.id} value={wh.id}>
                        {wh.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Motivo */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  4. Motivo da Avaria
                </label>
                <select
                  value={avariaMotivo}
                  onChange={(e) => setAvariaMotivo(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#081320] border border-slate-700 rounded-xl text-white text-xs"
                >
                  <option value="Quebra no manuseio/transporte">Quebra no manuseio/transporte</option>
                  <option value="Embalagem rasgada ou violada">Embalagem rasgada ou violada</option>
                  <option value="Produto vencido ou próximo do vencimento">Produto vencido ou próximo do vencimento</option>
                  <option value="Mercadoria molhada / umidade">Mercadoria molhada / umidade</option>
                  <option value="Defeito de fabricação">Defeito de fabricação</option>
                  <option value="Outro">Outro motivo</option>
                </select>
              </div>

              {/* Observação */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  5. Observações do Operador
                </label>
                <textarea
                  value={avariaObs}
                  onChange={(e) => setAvariaObs(e.target.value)}
                  placeholder="Ex: Caixa caiu da prateleira na Rua B, garrafas quebradas..."
                  className="w-full px-3 py-2 bg-[#081320] border border-slate-700 rounded-xl text-white text-xs h-18 resize-none"
                />
              </div>

              {/* Foto com a Câmera do Celular */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  6. Foto da Mercadoria Danificada (Câmera)
                </label>
                <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-700 hover:border-[#FF5F15] rounded-xl bg-[#081320] cursor-pointer transition">
                  {avariaPhotoBase64 ? (
                    <div className="relative w-full aspect-video rounded-lg overflow-hidden border border-slate-700">
                      <img
                        src={avariaPhotoBase64}
                        alt="Foto da avaria"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-[10px] text-white font-bold">
                        Trocar Foto
                      </span>
                    </div>
                  ) : (
                    <div className="text-center">
                      <Camera className="w-8 h-8 text-[#FF5F15] mx-auto mb-1" />
                      <span className="text-xs font-bold text-white block">Tirar Foto com a Câmera</span>
                      <span className="text-[10px] text-slate-400">Clique para abrir a câmera do smartphone</span>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={avariaSubmitting || !avariaProduct}
                className="w-full py-3.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 disabled:opacity-50 text-white font-extrabold rounded-xl text-sm shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>{avariaSubmitting ? 'Registrando...' : 'Confirmar e Abater Estoque'}</span>
              </button>
            </form>
          </div>
        )}
      </main>

      {/* Bottom Navigation Bar (App Mobile Touch-Friendly) */}
      <nav className="fixed bottom-0 inset-x-0 bg-[#0B1B2D]/95 backdrop-blur-md border-t border-slate-800 z-30 px-2 py-2">
        <div className="max-w-md mx-auto grid grid-cols-5 gap-1 text-center">
          <button
            onClick={() => setActiveTab('scanner')}
            className={`py-2 px-1 rounded-xl flex flex-col items-center gap-1 transition ${
              activeTab === 'scanner'
                ? 'text-[#FF5F15] bg-[#FF5F15]/10 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ScanLine className="w-5 h-5" />
            <span className="text-[10px]">Scanner</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('picking');
              loadPickingTasks();
            }}
            className={`py-2 px-1 rounded-xl flex flex-col items-center gap-1 transition ${
              activeTab === 'picking'
                ? 'text-[#FF5F15] bg-[#FF5F15]/10 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Boxes className="w-5 h-5" />
            <span className="text-[10px]">Picking</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('inventario');
              loadInventorySessions();
            }}
            className={`py-2 px-1 rounded-xl flex flex-col items-center gap-1 transition ${
              activeTab === 'inventario'
                ? 'text-[#FF5F15] bg-[#FF5F15]/10 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ClipboardList className="w-5 h-5" />
            <span className="text-[10px]">Inventário</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('recebimento');
              loadReceiptOrders();
            }}
            className={`py-2 px-1 rounded-xl flex flex-col items-center gap-1 transition ${
              activeTab === 'recebimento'
                ? 'text-[#FF5F15] bg-[#FF5F15]/10 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Inbox className="w-5 h-5" />
            <span className="text-[10px]">Doca</span>
          </button>

          <button
            onClick={() => setActiveTab('avaria')}
            className={`py-2 px-1 rounded-xl flex flex-col items-center gap-1 transition ${
              activeTab === 'avaria'
                ? 'text-[#FF5F15] bg-[#FF5F15]/10 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldAlert className="w-5 h-5" />
            <span className="text-[10px]">Avarias</span>
          </button>
        </div>
      </nav>

      {/* Modal Scanner de Câmera */}
      <MobileBarcodeScanner
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleScannerResult}
        title={
          scannerAction === 'search'
            ? 'Escanear Produto / Saldo'
            : scannerAction === 'picking'
            ? 'Bipar Item da Separação'
            : 'Bipar Produto Avariado'
        }
      />
    </div>
  );
}
