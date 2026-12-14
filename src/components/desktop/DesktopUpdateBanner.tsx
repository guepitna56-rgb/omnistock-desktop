'use client';

import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, Sparkles, X } from 'lucide-react';

interface UpdateState {
  status: 'idle' | 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'offline-or-error';
  version?: string;
  percent?: number;
}

export function DesktopUpdateBanner() {
  const [updateState, setUpdateState] = useState<UpdateState>({ status: 'idle' });
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const api = (window as any)?.omnistockDesktop;
    if (!api?.onUpdateStatus) return;

    const unsubscribe = api.onUpdateStatus((data: UpdateState) => {
      setUpdateState(data);
      if (data.status === 'available' || data.status === 'downloaded') {
        setDismissed(false);
      }
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  if (dismissed) return null;
  if (
    updateState.status !== 'available' &&
    updateState.status !== 'downloading' &&
    updateState.status !== 'downloaded'
  ) {
    return null;
  }

  const handleDownload = () => {
    (window as any)?.omnistockDesktop?.downloadUpdate?.();
  };

  const handleInstall = () => {
    (window as any)?.omnistockDesktop?.quitAndInstall?.();
  };

  return (
    <div className="bg-gradient-to-r from-blue-700 to-indigo-700 text-white px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-3 shadow-md">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
        {updateState.status === 'available' && (
          <span>
            Nova versão <strong>v{updateState.version}</strong> disponível no GitHub! Seus dados locais serão preservados.
          </span>
        )}
        {updateState.status === 'downloading' && (
          <span>
            Baixando atualização... <strong>{updateState.percent || 0}%</strong>
          </span>
        )}
        {updateState.status === 'downloaded' && (
          <span>
            Atualização <strong>v{updateState.version}</strong> pronta para instalar! Reinicie para aplicar sem perder seus dados.
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {updateState.status === 'available' && (
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white text-blue-800 font-bold hover:bg-blue-50 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar Atualização</span>
          </button>
        )}
        {updateState.status === 'downloaded' && (
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 font-bold hover:bg-emerald-300 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reiniciar e Atualizar</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="p-1 text-white/70 hover:text-white rounded"
          title="Fechar aviso"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
