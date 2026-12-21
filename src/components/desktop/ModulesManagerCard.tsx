'use client';

import React, { useEffect, useState } from 'react';
import {
  Boxes,
  ShoppingBag,
  ListChecks,
  Truck,
  ShoppingCart,
  DollarSign,
  BarChart3,
  FolderTree,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  Sparkles,
} from 'lucide-react';

interface ModuleOption {
  key: string;
  label: string;
  description: string;
  icon: React.ElementType;
  required?: boolean;
}

const MODULE_OPTIONS: ModuleOption[] = [
  {
    key: 'estoque',
    label: 'Estoque & Armazenagem',
    description: 'Saldo físico, entradas, saídas, ajustes, inventário e lotes.',
    icon: Boxes,
    required: true,
  },
  {
    key: 'cadastros',
    label: 'Estrutura & Cadastros',
    description: 'Catálogo de produtos, depósitos, prateleiras e categorias.',
    icon: FolderTree,
    required: true,
  },
  {
    key: 'vendas',
    label: 'Vendas & Comercial',
    description: 'Pedidos de venda, cadastro de clientes e vendedores.',
    icon: ShoppingBag,
  },
  {
    key: 'wms',
    label: 'Operações de Armazém (Separação)',
    description: 'Fila de separação, conferência cega e expedição de pedidos.',
    icon: ListChecks,
  },
  {
    key: 'logistica',
    label: 'Logística & Entregas',
    description: 'Romaneios de carga, rotas, motoristas, veículos e transportadoras.',
    icon: Truck,
  },
  {
    key: 'compras',
    label: 'Compras & Suprimentos',
    description: 'Pedidos de compra, recebimento de mercadorias e fornecedores.',
    icon: ShoppingCart,
  },
  {
    key: 'financeiro',
    label: 'Financeiro & Faturamento',
    description: 'Contas a pagar, receber, fluxo de caixa e despesas.',
    icon: DollarSign,
  },
  {
    key: 'relatorios',
    label: 'Relatórios Operacionais',
    description: 'Relatórios de estoque, movimentações, vendas e curva ABC.',
    icon: BarChart3,
  },
];

const PRESETS = [
  {
    label: 'Estoque Simples (Enxuto)',
    modules: ['cadastros', 'estoque', 'relatorios'],
  },
  {
    label: 'Estoque + Vendas',
    modules: ['cadastros', 'estoque', 'vendas', 'compras', 'relatorios'],
  },
  {
    label: 'Completo (Todos)',
    modules: MODULE_OPTIONS.map((m) => m.key),
  },
];

export function ModulesManagerCard() {
  const [selected, setSelected] = useState<string[]>(MODULE_OPTIONS.map((m) => m.key));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    fetch('/api/empresa/modules', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.modules)) {
          setSelected(data.modules);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggleModule = (key: string, required?: boolean) => {
    if (required) return;
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setFeedback(null);
      const res = await fetch('/api/empresa/modules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modules: selected }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Erro ao salvar módulos.' });
        return;
      }
      setSelected(data.modules);
      setFeedback({ type: 'success', message: 'Módulos salvos! Recarregando menu lateral...' });
      setTimeout(() => window.location.reload(), 650);
    } catch {
      setFeedback({ type: 'error', message: 'Erro de conexão com o servidor local.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Módulos e Funcionalidades Ativas</h2>
          <p className="text-xs text-slate-500">
            Desative os módulos que você não usa para deixar o menu mais limpo e simples no dia a dia.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving || loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition disabled:opacity-50 cursor-pointer shrink-0"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>Salvar e Aplicar</span>
        </button>
      </div>

      {/* Presets Rápidos */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-orange-500" /> Perfis rápidos:
        </span>
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => setSelected(preset.modules)}
            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 transition cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {loading ? (
        <div className="py-6 flex items-center justify-center text-slate-400 text-xs gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Carregando módulos...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {MODULE_OPTIONS.map((mod) => {
            const Icon = mod.icon;
            const active = selected.includes(mod.key);
            return (
              <button
                key={mod.key}
                type="button"
                onClick={() => toggleModule(mod.key, mod.required)}
                className={`p-3 rounded-xl border text-left transition flex flex-col justify-between gap-2 ${
                  active
                    ? 'bg-blue-50/50 border-blue-300 ring-1 ring-blue-100'
                    : 'bg-slate-50/70 border-slate-200 opacity-75 hover:opacity-100'
                } ${mod.required ? 'cursor-default' : 'cursor-pointer'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${active ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      mod.required
                        ? 'bg-slate-200 text-slate-700'
                        : active
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {mod.required ? 'Essencial' : active ? 'Ativo' : 'Oculto'}
                  </span>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">{mod.label}</div>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{mod.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
