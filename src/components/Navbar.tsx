'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Building2, 
  Boxes, 
  ShieldCheck, 
  Database, 
  Store,
  Layers,
  ArrowRightLeft
} from 'lucide-react';
import { isFirebaseConfigured } from '@/lib/firebase/config';

export function Navbar({ activeTenantName }: { activeTenantName?: string }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');
  const isApp = pathname.startsWith('/app');
  const firebaseReady = isFirebaseConfigured();

  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo e Nome da Plataforma */}
          <div className="flex items-center space-x-6">
            <Link href="/" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
                <Boxes className="w-6 h-6" />
              </div>
              <div>
                <span className="font-bold text-lg text-slate-900 tracking-tight block leading-tight">
                  OmniStock <span className="text-blue-600 text-xs font-semibold uppercase px-1.5 py-0.5 rounded-sm bg-blue-50 border border-blue-200">SaaS</span>
                </span>
                <span className="text-xs text-slate-500 hidden sm:block">Distribuição & Multi-Estoque</span>
              </div>
            </Link>

            {/* Links Centrais */}
            <nav className="hidden md:flex items-center space-x-1 pl-4 border-l border-slate-200">
              <Link
                href="/app"
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isApp 
                    ? 'bg-blue-50 text-blue-700 font-semibold' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Store className="w-4 h-4 text-blue-600" />
                <span>Portal da Distribuidora</span>
                {activeTenantName && (
                  <span className="text-xs bg-white text-slate-600 px-2 py-0.5 rounded-full border border-slate-200 truncate max-w-[140px]">
                    {activeTenantName}
                  </span>
                )}
              </Link>
            </nav>
          </div>

          {/* Status do Firebase e Ações Rápidas */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 px-2.5 py-1 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-800 border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Firebase Multi-Tenant:</span>
              <span className="font-semibold">{firebaseReady ? 'Conectado' : 'Pronto p/ Produção'}</span>
            </div>

            <Link
              href="/login"
              className="inline-flex items-center space-x-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition"
            >
              <Store className="w-3.5 h-3.5 text-slate-500" />
              <span>Acessar Plataforma</span>
            </Link>
          </div>

        </div>
      </div>
    </header>
  );
}
