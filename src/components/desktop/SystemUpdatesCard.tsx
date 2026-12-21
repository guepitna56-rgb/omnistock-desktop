'use client';

import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  Download,
  CheckCircle2,
  AlertCircle,
  GitBranch,
  ExternalLink,
  Sparkles,
  Loader2,
} from 'lucide-react';

interface UpdateStatus {
  status: 'idle' | 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'offline-or-error';
  version?: string;
  percent?: number;
}

export function SystemUpdatesCard() {
  const [currentVersion, setCurrentVersion] = useState('1.0.2');
  const [githubRepo, setGithubRepo] = useState('guepitna56-rgb/omnistock-desktop');
  const [isDesktop, setIsDesktop] = useState(false);
  const [status, setStatus] = useState<UpdateStatus>({ status: 'idle' });
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const api = (window as any)?.omnistockDesktop;
    if (api?.getDiagnostics) {
      setIsDesktop(true);
      api.getDiagnostics().then((d: any) => {
        if (d?.appVersion) setCurrentVersion(d.appVersion);
        if (d?.githubOwner && d?.githubRepo) setGithubRepo(`${d.githubOwner}/${d.githubRepo}`);
      });
    }
    if (api?.onUpdateStatus) {
      return api.onUpdateStatus((data: UpdateStatus) => {
        setStatus(data);
        if (data.status === 'downloading') {
          setFeedback({ type: 'info', text: `Baixando nova versão... ${data.percent || 0}%` });
        } else if (data.status === 'downloaded') {
          setFeedback({
            type: 'success',
            text: `Versão v${data.version} baixada e pronta para instalar! Clique em "Reiniciar e Atualizar".`,
          });
        }
      });
    }
  }, []);

  const handleCheck = async () => {
    setChecking(true);
    setFeedback(null);
    const api = (window as any)?.omnistockDesktop;

    if (api?.checkForUpdates) {
      try {
        const res = await api.checkForUpdates();
        if (res?.ok && res.hasUpdate) {
          setStatus({ status: 'available', version: res.latestVersion });
          setFeedback({
            type: 'success',
            text: `Nova versão v${res.latestVersion} encontrada no GitHub! Clique em "Baixar Nova Versão".`,
          });
          return;
        }
        if (res?.ok && !res.hasUpdate) {
          setStatus({ status: 'not-available' });
          setFeedback({
            type: 'info',
            text: `Você já está na versão mais recente (v${res.currentVersion}).`,
          });
          return;
        }
      } catch {
        // segue para erro abaixo
      }
    }

    // Fallback: verifica diretamente o latest.yml público no GitHub
    try {
      const resp = await fetch(`https://github.com/${githubRepo}/releases/latest/download/latest.yml`, {
        cache: 'no-store',
      });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const yml = await resp.text();
      const match = yml.match(/^version:\s*([^\s]+)/m);
      const latest = match?.[1]?.trim();
      if (latest && latest !== currentVersion) {
        setStatus({ status: 'available', version: latest });
        setFeedback({
          type: 'success',
          text: `Nova versão v${latest} disponível no GitHub!`,
        });
      } else {
        setStatus({ status: 'not-available' });
        setFeedback({
          type: 'info',
          text: `Você já está na versão mais recente (v${currentVersion}).`,
        });
      }
    } catch {
      setStatus({ status: 'offline-or-error' });
      setFeedback({
        type: 'error',
        text: 'Sem conexão com o GitHub no momento. Verifique sua internet e tente novamente.',
      });
    } finally {
      setChecking(false);
    }
  };

  const handleDownload = async () => {
    const api = (window as any)?.omnistockDesktop;
    if (api?.downloadUpdate) {
      await api.downloadUpdate();
    } else {
      window.open(`https://github.com/${githubRepo}/releases/latest`, '_blank');
    }
  };

  const handleInstall = () => {
    (window as any)?.omnistockDesktop?.quitAndInstall?.();
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <GitBranch className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Atualizações do Sistema (GitHub)</h2>
            <p className="text-xs text-slate-500">
              Verifique, baixe e instale novas versões direto do repositório oficial sem perder seus dados.
            </p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-mono font-bold text-slate-800">
          Versão instalada: v{currentVersion}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Repositório Conectado</div>
          <div className="font-mono font-semibold text-slate-800 mt-1">{githubRepo}</div>
        </div>
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Modo de Atualização</div>
          <div className="font-semibold text-slate-800 mt-1">
            {isDesktop ? 'Automática ao abrir e a cada 30 min' : 'Consulta manual (modo navegador)'}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-lg text-xs flex items-center gap-2 font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : feedback.type === 'info'
              ? 'bg-blue-50 text-blue-800 border border-blue-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : feedback.type === 'info' ? (
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {status.status === 'downloading' && (
        <div className="space-y-1">
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-300"
              style={{ width: `${status.percent || 0}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-500 font-mono text-right">{status.percent || 0}%</div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleCheck}
          disabled={checking || status.status === 'downloading'}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition disabled:opacity-50 cursor-pointer"
        >
          {checking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          <span>Verificar Atualizações Agora</span>
        </button>

        {status.status === 'available' && (
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar Nova Versão (v{status.version})</span>
          </button>
        )}

        {status.status === 'downloaded' && (
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-lg transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reiniciar e Instalar</span>
          </button>
        )}

        <a
          href={`https://github.com/${githubRepo}/releases`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition ml-auto"
        >
          <span>Ver Releases no GitHub</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
