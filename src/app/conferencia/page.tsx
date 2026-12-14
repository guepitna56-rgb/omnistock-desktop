'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  CheckCircle2, 
  Search, 
  Filter, 
  ArrowRight, 
  AlertTriangle, 
  Clock, 
  CheckCircle, 
  Package, 
  Play, 
  RefreshCw,
  User,
  ShieldCheck
} from 'lucide-react';
import { CheckingTaskStatus, OrderPriority } from '@/lib/db/types';

interface CheckingQueueItem {
  id: string;
  sales_order_id: string;
  picking_task_id: string;
  order_number: string;
  customer_name: string;
  priority: OrderPriority;
  status: CheckingTaskStatus;
  order_status: string;
  checked_by_user_id: string | null;
  checked_by_name: string | null;
  total_items: number;
  expected_units: number;
  checked_units: number;
  has_discrepancy: boolean;
  discrepancy_count: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

function CheckingQueueContent() {
  const router = useRouter();
  const [tasks, setTasks] = useState<CheckingQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchQueue = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (searchTerm) params.append('search', searchTerm);

      const res = await fetch(`/api/conferencia?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error('Erro ao carregar fila de conferência:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchQueue();
  };

  const handleStartTask = async (taskId: string) => {
    try {
      setActionLoading(taskId);
      const res = await fetch(`/api/conferencia/${taskId}/iniciar`, { method: 'POST' });
      if (res.ok) {
        router.push(`/conferencia/${taskId}`);
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao iniciar conferência');
      }
    } catch {
      alert('Falha na comunicação com o servidor');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status: CheckingTaskStatus) => {
    switch (status) {
      case 'AGUARDANDO':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            Aguardando Início
          </span>
        );
      case 'EM_CONFERENCIA':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 animate-pulse">
            Em Conferência
          </span>
        );
      case 'PENDENCIA':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            Divergência Aberta
          </span>
        );
      case 'CONFERIDO':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Conferido 100%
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
    <AppLayout requiredPermission="CHECKING_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-7 h-7 text-[#FF5F15]" />
              Conferência Cega de Mercadorias (Checking)
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Validação física dos itens separados antes da expedição com prevenção de trocas e faltas
            </p>
          </div>
          <button
            onClick={fetchQueue}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition border border-slate-200 self-start cursor-pointer shadow-xs"
          >
            <RefreshCw className="w-4 h-4" /> Atualizar Fila
          </button>
        </div>

        {/* Filtros e Busca */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between shadow-xs">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por pedido, cliente ou conferente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F15]"
            />
          </form>

          <div className="flex items-center gap-3">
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
                <option value="EM_CONFERENCIA">Em Conferência</option>
                <option value="PENDENCIA">Com Divergência</option>
                <option value="CONFERIDO">Conferidos</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tabela de Tarefas de Conferência */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-12 text-center text-slate-500">
              <div className="w-8 h-8 border-3 border-[#FF5F15] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Carregando fila de conferência...
            </div>
          ) : tasks.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <ShieldCheck className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-base font-semibold text-slate-800">Nenhum pedido na fila de conferência</p>
              <p className="text-sm text-slate-500 mt-1">
                Conforme as tarefas de separação forem finalizadas no armazém, elas aparecerão aqui automaticamente.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="bg-slate-50 text-slate-500 uppercase text-xs border-b border-slate-200 font-semibold tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5">Pedido</th>
                    <th className="px-4 py-3.5">Cliente</th>
                    <th className="px-4 py-3.5">Itens / Esperado</th>
                    <th className="px-4 py-3.5">Progresso</th>
                    <th className="px-4 py-3.5">Conferente</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.map((task) => {
                    const percent = task.expected_units > 0 
                      ? Math.round((task.checked_units / task.expected_units) * 100) 
                      : 0;

                    return (
                      <tr key={task.id} className="hover:bg-slate-50/70 transition">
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
                          <span className="text-slate-400 text-xs ml-1">({task.expected_units} un)</span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="w-32">
                            <div className="flex justify-between text-xs mb-1 font-medium text-slate-600">
                              <span>{task.checked_units}/{task.expected_units}</span>
                              <span className="font-bold text-slate-900">{percent}%</span>
                            </div>
                            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                              <div 
                                className={`h-full rounded-full transition-all duration-300 ${
                                  task.has_discrepancy 
                                    ? 'bg-rose-500' 
                                    : percent === 100 
                                      ? 'bg-emerald-500' 
                                      : 'bg-indigo-600'
                                }`}
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-600 text-xs">
                          {task.checked_by_name ? (
                            <span className="flex items-center gap-1.5 font-medium text-slate-800">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              {task.checked_by_name}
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
                              href={`/conferencia/${task.id}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition border border-slate-200"
                            >
                              Conferir <ArrowRight className="w-3.5 h-3.5" />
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

export default function CheckingQueuePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-[#FF5F15] border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <CheckingQueueContent />
    </Suspense>
  );
}
