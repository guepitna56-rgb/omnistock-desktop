'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Crown, Lock, Mail, ArrowRight, X, ShieldAlert, Cpu, Eye, EyeOff } from 'lucide-react';

interface SaasEasterEggModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultEmail?: string;
}

export function SaasEasterEggModal({ isOpen, onClose, defaultEmail = 'aisyncweb@gmail.com' }: SaasEasterEggModalProps) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail);
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setSenha('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();
    const cleanSenha = senha.trim();

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, senha: cleanSenha }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Credenciais de superadministrador inválidas.');
        return;
      }

      const isSuper = Boolean(data.user?.is_super_admin === true || data.user?.perfil === 'SUPER_ADMIN');
      if (!isSuper) {
        setError('Acesso negado: Este terminal é restrito exclusivamente ao Super Administrador.');
        return;
      }

      onClose();
      router.push('/admin');
    } catch {
      setError('Falha de conexão com o servidor seguro.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div 
        className="w-full max-w-md rounded-2xl bg-[#081320] border border-amber-500/40 p-6 shadow-2xl shadow-amber-500/10 text-white relative ring-1 ring-amber-500/20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fechar Modal */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          title="Fechar terminal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Cabeçalho do Easter Egg */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white tracking-wide">Terminal Master SaaS</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                ROOT
              </span>
            </div>
            <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
              <Cpu className="w-3 h-3 text-cyan-400" /> Acesso Restrito à Gestão da Infraestrutura
            </span>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-start gap-2 animate-fadeIn">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              E-mail do Administrador Master
            </label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="master@omnistock.com.br"
                className="w-full pl-9 pr-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-800 rounded-lg focus:outline-hidden focus:border-amber-500 focus:ring-1 focus:ring-amber-500 placeholder-slate-600 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Chave de Acesso / Senha Master
            </label>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={senha}
                onChange={(e) => {
                  setSenha(e.target.value);
                  if (error) setError(null);
                }}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-9 py-1.5 text-xs text-white bg-slate-950 border border-slate-800 rounded-lg focus:outline-hidden focus:border-amber-500 focus:ring-1 focus:ring-amber-500 placeholder-slate-600 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-300 focus:outline-hidden cursor-pointer"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-extrabold text-xs shadow-md shadow-amber-500/20 transition disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>{loading ? 'Validando Root Access...' : 'Entrar no Painel Global Master'}</span>
            {!loading && <ArrowRight className="w-3.5 h-3.5" />}
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
          <span>Atalho rápido: Ctrl + Shift + S</span>
          <span className="font-mono text-amber-500/70">OmniStock Root Engine</span>
        </div>
      </div>
    </div>
  );
}
