'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { ShieldAlert, ArrowRight, X } from 'lucide-react';

const DISMISS_KEY = 'omnistock_password_reminder_dismissed';

export function FirstAccessSecurityModal() {
  const router = useRouter();
  const pathname = usePathname();
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    // Respeita imediatamente se o usuário clicou em "Fazer depois" nesta sessão
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === '1') {
        setShowModal(false);
        return;
      }
    } catch {
      // ignore
    }

    if (pathname === '/configuracoes') {
      setShowModal(false);
      return;
    }

    let active = true;
    fetch('/api/auth/first-access-status', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        try {
          if (sessionStorage.getItem(DISMISS_KEY) === '1') return;
        } catch {
          // ignore
        }
        if (data?.isDefaultCredentials === true) {
          setShowModal(true);
        } else {
          setShowModal(false);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [pathname]);

  const handleDismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
    setShowModal(false);
  };

  if (!showModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-amber-200 shadow-2xl max-w-md w-full p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Altere sua Senha Inicial
              </h3>
              <p className="text-[11px] text-slate-500">
                Aviso único de primeiro acesso
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
            title="Lembrar depois"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 space-y-1">
          <p>
            Você ainda está usando o login padrão de instalação (<strong>admin@distribuidora.com.br</strong> / <strong>admin123</strong>).
          </p>
          <p>
            Defina uma nova senha e e-mail em <strong>Configurações &gt; Conta e Segurança</strong>. Se optar por fazer depois, este aviso não voltará a aparecer nesta sessão.
          </p>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleDismiss}
            className="flex-1 py-2 px-3 border border-slate-300 text-slate-700 font-semibold rounded-lg text-xs hover:bg-slate-50 transition cursor-pointer"
          >
            Fazer depois
          </button>
          <button
            type="button"
            onClick={() => {
              handleDismiss();
              router.push('/configuracoes');
            }}
            className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Alterar Senha Agora</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
