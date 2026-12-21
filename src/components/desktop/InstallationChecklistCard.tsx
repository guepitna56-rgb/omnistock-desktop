'use client';

import React, { useEffect, useState, useRef } from 'react';
import {
  Database,
  CheckCircle2,
  AlertTriangle,
  FolderOpen,
  Download,
  Upload,
  RefreshCw,
  GitBranch,
  Loader2,
  Trash2,
} from 'lucide-react';

interface HealthData {
  readWriteOk: boolean;
  errorDetail: string | null;
  dataDir: string;
  dbFile: string;
  dbSizeBytes: number;
  isDefaultCredentials: boolean;
  counts: Record<string, number>;
}

interface ElectronDiagnostics {
  isDesktop: boolean;
  appVersion: string;
  userDataPath: string;
  dbDir: string;
  dbFile: string;
  githubOwner: string;
  githubRepo: string;
  isPackaged: boolean;
}

const TABLE_LABELS: Record<string, string> = {
  users: 'Usuários',
  products: 'Produtos',
  categories: 'Categorias',
  warehouses: 'Depósitos',
  warehouse_locations: 'Prateleiras / Locais',
  customers: 'Clientes',
  suppliers: 'Fornecedores',
  sales_orders: 'Pedidos de Venda',
  purchase_orders: 'Pedidos de Compra',
  stock_movements: 'Movimentações',
};

export function InstallationChecklistCard() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [diag, setDiag] = useState<ElectronDiagnostics | null>(null);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadChecklist = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/system/health-check', { cache: 'no-store' });
      if (res.ok) {
        setHealth(await res.json());
      }
      const api = (window as any)?.omnistockDesktop;
      if (api?.getDiagnostics) {
        const d = await api.getDiagnostics();
        setDiag(d);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChecklist();
  }, []);

  const handleOpenFolder = async () => {
    const api = (window as any)?.omnistockDesktop;
    if (api?.openDataFolder) {
      await api.openDataFolder();
    } else {
      setMessage({ type: 'error', text: 'Abertura direta de pasta disponível apenas no executável Desktop.' });
    }
  };

  const handleExportBackup = () => {
    window.location.href = '/api/backup/export';
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImporting(true);
      setMessage(null);
      const text = await file.text();
      const parsed = JSON.parse(text);

      const res = await fetch('/api/backup/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: 'error', text: data.error || 'Falha ao importar backup.' });
        return;
      }

      setMessage({ type: 'success', text: 'Backup restaurado com sucesso! Recarregando contagens...' });
      await loadChecklist();
    } catch {
      setMessage({ type: 'error', text: 'Arquivo JSON inválido ou corrompido.' });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleResetData = async () => {
    if (!confirm('Tem certeza que deseja zerar TODOS os produtos, categorias, vendas e movimentações? Sua empresa e usuários serão mantidos (um backup automático será salvo antes).')) {
      return;
    }
    try {
      setResetting(true);
      setMessage(null);
      const res = await fetch('/api/backup/reset', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: 'error', text: data.error || 'Erro ao zerar dados.' });
        return;
      }
      setMessage({ type: 'success', text: data.message });
      await loadChecklist();
    } catch {
      setMessage({ type: 'error', text: 'Erro de conexão ao zerar dados.' });
    } finally {
      setResetting(false);
    }
  };

  const handleCheckUpdates = async () => {
    const api = (window as any)?.omnistockDesktop;
    if (api?.checkForUpdates) {
      setMessage({ type: 'success', text: 'Consultando repositório no GitHub...' });
      const res = await api.checkForUpdates();
      if (res?.ok && res.hasUpdate) {
        setMessage({
          type: 'success',
          text: `Nova versão v${res.latestVersion} disponível! Clique em "Baixar Atualização" no banner no topo da tela.`,
        });
      } else if (res?.ok && !res.hasUpdate) {
        setMessage({
          type: 'success',
          text: `Você já está na versão mais recente (v${res.currentVersion}).`,
        });
      } else {
        setMessage({
          type: 'error',
          text: 'Não foi possível consultar o GitHub agora (verifique sua conexão com a internet ou se já há uma Release publicada).',
        });
      }
    } else {
      setMessage({ type: 'error', text: 'Auto-atualização ativa apenas no aplicativo instalado (.exe).' });
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Checklist de Instalação e Banco de Dados Local
            </h2>
            <p className="text-xs text-slate-500">
              Diagnóstico em tempo real do armazenamento local, segurança inicial e atualizações via GitHub.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadChecklist}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Testar Novamente</span>
        </button>
      </div>

      {message && (
        <div
          className={`p-3 rounded-lg text-xs font-medium ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {loading && !health ? (
        <div className="py-8 flex items-center justify-center text-slate-400 gap-2 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Executando teste de leitura e gravação...</span>
        </div>
      ) : (
        <>
          {/* Cards de Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div
              className={`p-3.5 rounded-xl border ${
                health?.readWriteOk
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-rose-50/70 border-rose-200'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                <CheckCircle2
                  className={`w-4 h-4 ${health?.readWriteOk ? 'text-emerald-600' : 'text-rose-600'}`}
                />
                <span>Banco Local (Leitura/Gravação)</span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {health?.readWriteOk
                  ? `Operacional (${((health.dbSizeBytes || 0) / 1024).toFixed(1)} KB)`
                  : health?.errorDetail || 'Erro ao testar escrita local'}
              </p>
            </div>

            <div
              className={`p-3.5 rounded-xl border ${
                health?.isDefaultCredentials
                  ? 'bg-amber-50/80 border-amber-200'
                  : 'bg-emerald-50/70 border-emerald-200'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                {health?.isDefaultCredentials ? (
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                )}
                <span>Credenciais Iniciais</span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {health?.isDefaultCredentials
                  ? 'Atenção: ainda usando o login inicial padrão. Altere acima em Conta e Segurança.'
                  : 'Login inicial já personalizado pelo cliente.'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl border bg-slate-50 border-slate-200">
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                <GitBranch className="w-4 h-4 text-slate-800" />
                <span>Atualizações via GitHub</span>
              </div>
              <p className="text-xs text-slate-600 mt-1 font-mono truncate">
                {diag ? `${diag.githubOwner}/${diag.githubRepo} (v${diag.appVersion})` : 'guepitna56-rgb/omnistock-desktop'}
              </p>
            </div>
          </div>

          {/* Caminho da Pasta no Windows */}
          <div className="p-3.5 rounded-xl bg-slate-900 text-slate-200 text-xs space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              Pasta do Banco de Dados no Computador
            </div>
            <div className="font-mono text-emerald-300 break-all">
              {diag?.dbDir || health?.dataDir || 'data/'}
            </div>
          </div>

          {/* Contagem de Registros por Tabela */}
          <div>
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Registros Salvos Localmente
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {Object.entries(TABLE_LABELS).map(([key, label]) => (
                <div key={key} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">{label}</div>
                  <div className="text-base font-bold font-mono text-slate-900">
                    {health?.counts?.[key] ?? 0}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ações de Pasta e Backup */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleOpenFolder}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg transition"
            >
              <FolderOpen className="w-4 h-4" />
              <span>Abrir Pasta do Banco</span>
            </button>

            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition"
            >
              <Download className="w-4 h-4" />
              <span>Exportar Backup (.json)</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition"
            >
              <Upload className="w-4 h-4" />
              <span>{importing ? 'Restaurando...' : 'Importar Backup (.json)'}</span>
            </button>

            <button
              type="button"
              disabled={resetting}
              onClick={handleResetData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{resetting ? 'Zerando...' : 'Zerar Dados'}</span>
            </button>

            <button
              type="button"
              onClick={handleCheckUpdates}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition ml-auto"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Verificar Atualização</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
