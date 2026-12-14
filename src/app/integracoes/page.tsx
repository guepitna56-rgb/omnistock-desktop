'use client';

import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  Globe, 
  Key, 
  Copy, 
  Check, 
  Trash2, 
  Plus, 
  RefreshCw, 
  ExternalLink, 
  Zap, 
  ShieldCheck, 
  Store, 
  Layers, 
  CheckCircle2, 
  AlertCircle,
  X,
  Code
} from 'lucide-react';

export default function IntegracoesPage() {
  const [keys, setKeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Modal Nova Chave
  const [modalOpen, setModalOpen] = useState(false);
  const [newKey, setNewKey] = useState({
    nome: '',
    canal: 'MERCADO_LIVRE',
    permite_consulta_estoque: true,
    permite_criar_pedidos: false,
    webhook_url: '',
  });
  const [savingKey, setSavingKey] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [testingEndpoint, setTestingEndpoint] = useState(false);

  useEffect(() => {
    loadKeys();
  }, []);

  async function loadKeys() {
    setLoading(true);
    try {
      const res = await fetch('/api/integracoes/chaves');
      if (res.ok) {
        const data = await res.json();
        setKeys(data.keys || []);
      }
    } catch {} finally {
      setLoading(false);
    }
  }

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    if (!newKey.nome.trim()) return;

    setSavingKey(true);
    try {
      const res = await fetch('/api/integracoes/chaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newKey),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erro ao gerar chave');
      }

      setModalOpen(false);
      setNewKey({
        nome: '',
        canal: 'MERCADO_LIVRE',
        permite_consulta_estoque: true,
        permite_criar_pedidos: false,
        webhook_url: '',
      });
      loadKeys();
    } catch (err: any) {
      alert(err.message || 'Falha ao criar chave de integração');
    } finally {
      setSavingKey(false);
    }
  }

  async function handleDeleteKey(id: string) {
    if (!confirm('Deseja realmente revogar esta chave de integração? Os sistemas externos conectados a ela perderão o acesso ao saldo imediatamente.')) {
      return;
    }

    try {
      const res = await fetch(`/api/integracoes/chaves/${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadKeys();
      }
    } catch {}
  }

  function handleCopy(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  function handleCopyEndpoint() {
    const url = `${window.location.origin}/api/v1/integracoes/estoque`;
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  }

  async function handleTestEndpoint(apiKey: string) {
    setTestingEndpoint(true);
    setTestResult(null);
    try {
      const res = await fetch(`/api/v1/integracoes/estoque`, {
        headers: { 'X-API-Key': apiKey },
      });
      const data = await res.json();
      setTestResult(data);
    } catch (err: any) {
      setTestResult({ error: err.message });
    } finally {
      setTestingEndpoint(false);
    }
  }

  return (
    <AppLayout requiredPermission="COMPANY_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">
              <Globe className="w-4 h-4 text-blue-600" />
              <span>Conectividade Omnichannel</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Central de Integrações & Sincronização de Estoque
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Conecte seus canais de venda (Mercado Livre, Shopify, Bling ERP, Tiny, Nuvemshop e PDVs) com saldo sincronizado em tempo real.
            </p>
          </div>

          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Conexão</span>
          </button>
        </div>

        {/* Card do Endpoint REST em Tempo Real */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-50/80 to-indigo-50/50 border border-blue-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Endpoint Oficial de Sincronização REST API (v1)
                </h3>
                <p className="text-xs text-slate-600">
                  Compatível com chamadas HTTP GET autenticadas via header <code className="text-blue-700 font-mono bg-blue-100/60 px-1 py-0.5 rounded">X-API-Key</code>.
                </p>
              </div>
            </div>

            <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Sincronização Ativa
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
            <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-700 font-mono text-xs font-bold">
              GET
            </span>
            <span className="flex-1 font-mono text-xs text-slate-700 truncate">
              {typeof window !== 'undefined' ? `${window.location.origin}/api/v1/integracoes/estoque` : '/api/v1/integracoes/estoque'}
            </span>
            <button
              onClick={handleCopyEndpoint}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-200 transition flex items-center gap-1.5 cursor-pointer"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUrl ? 'Copiado!' : 'Copiar URL'}</span>
            </button>
          </div>
        </div>

        {/* Listagem de Conexões Ativas */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Key className="w-4 h-4 text-blue-600" />
              <span>Chaves de Acesso e Sistemas Conectados</span>
            </h3>
            <span className="text-xs text-slate-500 font-medium">
              Total: {keys.length} integração(ões)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Nome da Conexão</th>
                  <th className="px-5 py-3.5">Canal</th>
                  <th className="px-5 py-3.5">Chave de API (Secret)</th>
                  <th className="px-5 py-3.5 text-center">Requisições</th>
                  <th className="px-5 py-3.5">Último Acesso</th>
                  <th className="px-5 py-3.5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
                      <span>Carregando integrações...</span>
                    </td>
                  </tr>
                ) : keys.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                      Nenhuma chave de integração criada. Clique em "+ Nova Conexão" para integrar sua loja.
                    </td>
                  </tr>
                ) : (
                  keys.map((k) => (
                    <tr key={k.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        {k.nome}
                      </td>
                      <td className="px-5 py-4">
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-semibold">
                          {k.canal}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-mono">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-600">
                            {k.api_key.substring(0, 14)}•••••••••••
                          </span>
                          <button
                            onClick={() => handleCopy(k.api_key, k.id)}
                            className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition cursor-pointer"
                            title="Copiar Chave Completa"
                          >
                            {copiedKey === k.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-center font-mono font-bold text-slate-900">
                        {k.total_requisicoes || 0}
                      </td>
                      <td className="px-5 py-4 text-slate-500 text-[11px]">
                        {k.ultimo_acesso ? new Date(k.ultimo_acesso).toLocaleString('pt-BR') : 'Nunca sincronizado'}
                      </td>
                      <td className="px-5 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleTestEndpoint(k.api_key)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer"
                          >
                            <Code className="w-3.5 h-3.5" />
                            <span>Testar</span>
                          </button>
                          <button
                            onClick={() => handleDeleteKey(k.id)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition cursor-pointer"
                            title="Revogar Chave"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Visualizador de Teste de Resposta da API */}
        {testResult && (
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Resposta da API de Integração em Tempo Real (JSON)</span>
              </h3>
              <button
                onClick={() => setTestResult(null)}
                className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Fechar
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-slate-900 border border-slate-800 font-mono text-[11px] text-emerald-400 max-h-60 overflow-y-auto">
              {JSON.stringify(testResult, null, 2)}
            </pre>
          </div>
        )}

        {/* Modal Nova Conexão */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-xl animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-600" />
                  <span>Criar Nova Conexão Omnichannel</span>
                </h3>
                <button
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateKey} className="space-y-4 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Nome da Conexão *
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Mercado Livre - Loja Oficial"
                    value={newKey.nome}
                    onChange={(e) => setNewKey({ ...newKey, nome: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Canal / Plataforma *
                  </label>
                  <select
                    value={newKey.canal}
                    onChange={(e) => setNewKey({ ...newKey, canal: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  >
                    <option value="MERCADO_LIVRE">Mercado Livre</option>
                    <option value="SHOPIFY">Shopify</option>
                    <option value="BLING">Bling ERP</option>
                    <option value="TINY">Tiny ERP</option>
                    <option value="NUVEMSHOP">Nuvemshop</option>
                    <option value="PDV">PDV Loja Física</option>
                    <option value="API_CUSTOM">API Customizada / E-commerce Próprio</option>
                  </select>
                </div>

                <div className="space-y-2 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newKey.permite_consulta_estoque}
                      onChange={(e) => setNewKey({ ...newKey, permite_consulta_estoque: e.target.checked })}
                      className="rounded text-blue-600 border-slate-300"
                    />
                    <span className="font-medium text-slate-700">Permitir Consulta de Estoque em Tempo Real</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newKey.permite_criar_pedidos}
                      onChange={(e) => setNewKey({ ...newKey, permite_criar_pedidos: e.target.checked })}
                      className="rounded text-blue-600 border-slate-300"
                    />
                    <span className="font-medium text-slate-700">Permitir Emissão de Pedidos Externos</span>
                  </label>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl border border-slate-200 transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingKey}
                    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-xs transition cursor-pointer"
                  >
                    {savingKey ? 'Gerando...' : 'Gerar Chave de API'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
