'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  ListChecks, 
  Search, 
  Filter, 
  ArrowRight, 
  AlertTriangle, 
  Clock, 
  CheckCircle, 
  Package, 
  Play, 
  RefreshCw,
  SlidersHorizontal,
  Flame,
  User,
  Building2
} from 'lucide-react';
import { OrderPriority, PickingTaskStatus } from '@/lib/db/types';

interface PickingQueueItem {
  id: string;
  sales_order_id: string;
  order_number: string;
  customer_name: string;
  priority: OrderPriority;
  status: PickingTaskStatus;
  order_status: string;
  assigned_to_user_id: string | null;
  assigned_to_name: string | null;
  total_items: number;
  total_units: number;
  picked_units: number;
  has_discrepancy: boolean;
  discrepancy_count: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

function PickingQueueContent() {
  const router = useRouter();
  const [tasks, setTasks] = useState<PickingQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchQueue = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (priorityFilter !== 'all') params.append('priority', priorityFilter);
      if (searchTerm) params.append('search', searchTerm);

      const res = await fetch(`/api/separacao?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error('Erro ao carregar fila de separação:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, [statusFilter, priorityFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchQueue();
  };

  const handleStartTask = async (taskId: string) => {
    try {
      setActionLoading(taskId);
      const res = await fetch(`/api/separacao/${taskId}/iniciar`, { method: 'POST' });
      if (res.ok) {
        router.push(`/separacao/${taskId}`);
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao iniciar separação');
      }
    } catch (err) {
      alert('Falha na comunicação com o servidor');
    } finally {
      setActionLoading(null);
    }
  };

  const getPriorityBadge = (priority: OrderPriority) => {
    switch (priority) {
      case 'URGENTE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <Flame className="w-3 h-3" /> URGENTE
          </span>
        );
      case 'ALTA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            ALTA
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            NORMAL
          </span>
        );
    }
  };

  const getStatusBadge = (status: PickingTaskStatus) => {
    switch (status) {
      case 'AGUARDANDO':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            Aguardando
          </span>
        );
      case 'EM_SEPARACAO':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 animate-pulse">
            Em Separação
          </span>
        );
      case 'PENDENCIA':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            Com Divergência
          </span>
        );
      case 'SEPARADO':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Separado
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  return (
    <AppLayout requiredPermission="PICKING_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <ListChecks className="w-7 h-7 text-[#FF5F15]" />
              Fila de Separação de Pedidos (Picking)
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Operação de armazém: ordene por prioridade, inicie rotas de coleta e valide produtos
            </p>
          </div>
          <button
            onClick={fetchQueue}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition border border-slate-200 self-start cursor-pointer shadow-xs"
          >
            <RefreshCw className="w-4 h-4" /> Atualizar Fila
          </button>
        </div>

        {/* Barra de Filtros e Busca */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between shadow-xs">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por número do pedido, cliente ou operador..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F15]"
            />
          </form>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Filter className="w-4 h-4 text-slate-400" />
              <span className="font-semibold text-xs text-slate-500">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:bg-white focus:border-[#FF5F15]"
              >
                <option value="all">Todos os Status</option>
                <option value="AGUARDANDO">Aguardando Início</option>
                <option value="EM_SEPARACAO">Em Separação</option>
                <option value="PENDENCIA">Com Divergência</option>
                <option value="SEPARADO">Separados</option>
              </select>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span className="font-semibold text-xs text-slate-500">Prioridade:</span>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:bg-white focus:border-[#FF5F15]"
              >
                <option value="all">Todas as Prioridades</option>
                <option value="URGENTE">Urgente</option>
                <option value="ALTA">Alta</option>
                <option value="NORMAL">Normal</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tabela de Tarefas de Separação */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-12 text-center text-slate-500">
              <div className="w-8 h-8 border-3 border-[#FF5F15] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Carregando fila operacional de armazém...
            </div>
          ) : tasks.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <Package className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-base font-semibold text-slate-800">Nenhum pedido na fila de separação</p>
              <p className="text-sm text-slate-500 mt-1">
                Quando novos pedidos de venda forem aprovados no comercial, eles surgirão automaticamente aqui.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="bg-slate-50 text-slate-500 uppercase text-xs border-b border-slate-200 font-semibold tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5">Prioridade</th>
                    <th className="px-4 py-3.5">Pedido</th>
                    <th className="px-4 py-3.5">Cliente</th>
                    <th className="px-4 py-3.5">Itens / Unidades</th>
                    <th className="px-4 py-3.5">Progresso</th>
                    <th className="px-4 py-3.5">Operador</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.map((task) => {
                    const percent = task.total_units > 0 
                      ? Math.round((task.picked_units / task.total_units) * 100) 
                      : 0;

                    return (
                      <tr 
                        key={task.id} 
                        className={`hover:bg-slate-50/70 transition ${
                          task.priority === 'URGENTE' ? 'bg-rose-50/40' : ''
                        }`}
                      >
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {getPriorityBadge(task.priority)}
                        </td>
                        <td className="px-4 py-3.5 font-bold font-mono text-blue-600 whitespace-nowrap">
                          <Link href={`/vendas/${task.sales_order_id}`} className="hover:underline">
                            {task.order_number}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="font-semibold text-slate-900">{task.customer_name}</span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="text-slate-800 font-semibold">{task.total_items} itens</span>
                          <span className="text-slate-400 text-xs ml-1">({task.total_units} un)</span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="w-32">
                            <div className="flex justify-between text-xs mb-1 font-medium text-slate-600">
                              <span>{task.picked_units}/{task.total_units}</span>
                              <span className="font-bold text-slate-900">{percent}%</span>
                            </div>
                            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                              <div 
                                className={`h-full rounded-full transition-all duration-300 ${
                                  task.has_discrepancy 
                                    ? 'bg-rose-500' 
                                    : percent === 100 
                                      ? 'bg-emerald-500' 
                                      : 'bg-blue-600'
                                }`}
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-600 text-xs">
                          {task.assigned_to_name ? (
                            <span className="flex items-center gap-1.5 font-medium text-slate-800">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              {task.assigned_to_name}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Não atribuído</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {getStatusBadge(task.status)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-right">
                          {task.status === 'AGUARDANDO' ? (
                            <button
                              onClick={() => handleStartTask(task.id)}
                              disabled={actionLoading === task.id}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FF5F15] hover:bg-[#EA580C] text-white rounded-lg text-xs font-bold shadow-xs transition disabled:opacity-50 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" /> Iniciar
                            </button>
                          ) : (
                            <Link
                              href={`/separacao/${task.id}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition border border-slate-200"
                            >
                              Acessar <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}

export default function PickingQueuePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-[#FF5F15] border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <PickingQueueContent />
    </Suspense>
  );
}
