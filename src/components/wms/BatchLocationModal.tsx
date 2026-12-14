'use client';

import React, { useState, useMemo } from 'react';
import { 
  X, 
  Layers, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  ArrowRight,
  Info,
  Warehouse,
  Boxes
} from 'lucide-react';
import { 
  generateWarehouseLocations, 
  WarehouseGenConfig, 
  GeneratedLocationItem 
} from '@/lib/wms/locationUtils';

interface BatchLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  warehouseId: string;
  warehouseName: string;
  onSuccess: () => void;
}

export function BatchLocationModal({
  isOpen,
  onClose,
  warehouseId,
  warehouseName,
  onSuccess,
}: BatchLocationModalProps) {
  const [prefixo, setPrefixo] = useState('');
  const [ruaTipo, setRuaTipo] = useState<'LETRAS' | 'NUMEROS'>('LETRAS');
  const [ruaInicio, setRuaInicio] = useState('A');
  const [ruaFim, setRuaFim] = useState('D');
  const [moduloInicio, setModuloInicio] = useState(1);
  const [moduloFim, setModuloFim] = useState(6);
  const [nivelInicio, setNivelInicio] = useState(1);
  const [nivelFim, setNivelFim] = useState(4);
  const [vaoInicio, setVaoInicio] = useState(1);
  const [vaoFim, setVaoFim] = useState(2);
  const [autoPickingGround, setAutoPickingGround] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generatedItems = useMemo<GeneratedLocationItem[]>(() => {
    try {
      const config: WarehouseGenConfig = {
        prefixo: prefixo.trim().toUpperCase(),
        ruaTipo,
        ruaInicio: ruaInicio.trim().toUpperCase(),
        ruaFim: ruaFim.trim().toUpperCase(),
        moduloInicio: Number(moduloInicio) || 1,
        moduloFim: Number(moduloFim) || 1,
        nivelInicio: Number(nivelInicio) || 1,
        nivelFim: Number(nivelFim) || 1,
        vaoInicio: Number(vaoInicio) || 1,
        vaoFim: Number(vaoFim) || 1,
        autoPickingGround,
      };
      return generateWarehouseLocations(config);
    } catch {
      return [];
    }
  }, [
    prefixo,
    ruaTipo,
    ruaInicio,
    ruaFim,
    moduloInicio,
    moduloFim,
    nivelInicio,
    nivelFim,
    vaoInicio,
    vaoFim,
    autoPickingGround,
  ]);

  const facilAcessoCount = useMemo(
    () => generatedItems.filter((i) => i.tipo === 'separacao').length,
    [generatedItems]
  );
  const estoqueAltoCount = useMemo(
    () => generatedItems.filter((i) => i.tipo === 'armazenagem').length,
    [generatedItems]
  );

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generatedItems.length === 0) {
      setError('A configuração informada não gerou nenhum código válido.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`/api/depositos/${warehouseId}/localizacoes/lote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locations: generatedItems.map((item) => ({
            codigo: item.codigo,
            nome: item.nome,
            tipo: item.tipo,
            descricao: item.descricao,
            status: 'ATIVO',
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao gerar prateleiras.');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Falha ao salvar no servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 via-slate-850 to-blue-950 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400 shadow-inner">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-lg text-white tracking-tight">
                  Criar Várias Prateleiras
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/20 uppercase">
                  Geração Rápida
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Monte todas as estantes do depósito{' '}
                <strong className="text-blue-200">{warehouseName}</strong> de uma só vez.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
              <div>
                <strong className="font-semibold block">Atenção:</strong>
                <span>{error}</span>
              </div>
            </div>
          )}

          {/* Grid de Configurações das Ruas e Estantes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Prefixo Opcional */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Prefixo do Galpão (Opcional)
              </label>
              <input
                type="text"
                value={prefixo}
                onChange={(e) => setPrefixo(e.target.value.toUpperCase())}
                placeholder="Ex: G1 ou nada"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono uppercase text-slate-900 focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Letra ou número antes do código (ex: <code className="text-slate-700">G1-A-01-01</code>).
              </p>
            </div>

            {/* Tipo de Rua */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Como chama as Ruas / Corredores?
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRuaTipo('LETRAS');
                    setRuaInicio('A');
                    setRuaFim('D');
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-all text-center ${
                    ruaTipo === 'LETRAS'
                      ? 'bg-blue-50 border-blue-600 text-blue-700 shadow-xs'
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Letras (Rua A, B, C...)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRuaTipo('NUMEROS');
                    setRuaInicio('1');
                    setRuaFim('5');
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-all text-center ${
                    ruaTipo === 'NUMEROS'
                      ? 'bg-blue-50 border-blue-600 text-blue-700 shadow-xs'
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Números (Rua 1, 2, 3...)
                </button>
              </div>
            </div>

            {/* Intervalo de Ruas */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Corredores / Ruas
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={ruaInicio}
                  onChange={(e) => setRuaInicio(e.target.value.toUpperCase())}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm font-mono text-center uppercase"
                  placeholder="Início"
                />
                <span className="text-slate-400 text-xs font-semibold">até</span>
                <input
                  type="text"
                  required
                  value={ruaFim}
                  onChange={(e) => setRuaFim(e.target.value.toUpperCase())}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm font-mono text-center uppercase"
                  placeholder="Fim"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Da Rua {ruaInicio} até a Rua {ruaFim}.
              </p>
            </div>

            {/* Estantes por Rua */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Quantas Estantes por Rua?
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={99}
                  required
                  value={moduloInicio}
                  onChange={(e) => setModuloInicio(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm font-mono text-center"
                />
                <span className="text-slate-400 text-xs font-semibold">até</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  required
                  value={moduloFim}
                  onChange={(e) => setModuloFim(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm font-mono text-center"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Estante 1 até a Estante {moduloFim}.
              </p>
            </div>

            {/* Andares de Altura */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Quantos Andares cada Estante tem?
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={nivelInicio}
                  onChange={(e) => setNivelInicio(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm font-mono text-center"
                />
                <span className="text-slate-400 text-xs font-semibold">até</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={nivelFim}
                  onChange={(e) => setNivelFim(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm font-mono text-center"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Andar 1 (chão) até o Andar {nivelFim} (alto).
              </p>
            </div>

            {/* Divisões por Andar */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Divisões por Andar (Vãos)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={vaoInicio}
                  onChange={(e) => setVaoInicio(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm font-mono text-center"
                />
                <span className="text-slate-400 text-xs font-semibold">até</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={vaoFim}
                  onChange={(e) => setVaoFim(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm font-mono text-center"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Quantas caixas ou paletes cabem lado a lado na mesma prateleira.
              </p>
            </div>
          </div>

          {/* Divisão Prática de Altura */}
          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/90 flex items-start gap-3">
            <input
              type="checkbox"
              id="autoPicking"
              checked={autoPickingGround}
              onChange={(e) => setAutoPickingGround(e.target.checked)}
              className="mt-1 w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
            />
            <label htmlFor="autoPicking" className="text-xs text-slate-700 cursor-pointer">
              <strong className="text-slate-900 block font-semibold mb-0.5">
                Divisão prática do armazém:
              </strong>
              Marcar automaticamente o <span className="font-semibold text-blue-800">1º Andar</span> como{' '}
              <strong className="text-purple-700">Fácil Acesso (chão, pega com a mão)</strong> e os{' '}
              <span className="font-semibold text-blue-800">Andares 2 em diante</span> como{' '}
              <strong className="text-blue-700">Estoque Alto (reserva nas alturas)</strong>.
            </label>
          </div>

          {/* Card Resumo do Volume e Amostra de Códigos */}
          <div className="bg-slate-900 text-white rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Boxes className="w-5 h-5 text-blue-400" />
                <span className="text-sm font-semibold">Total de Prateleiras:</span>
                <span className="text-base font-mono font-bold text-blue-300">
                  {generatedItems.length} locais
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-medium">
                  {facilAcessoCount} Fácil Acesso (Chão)
                </span>
                <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 font-medium">
                  {estoqueAltoCount} Estoque Alto (Reserva)
                </span>
              </div>
            </div>

            {/* Preview de códigos gerados */}
            <div>
              <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
                Exemplos de como vão ficar os códigos:
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono text-xs">
                {generatedItems.slice(0, 4).map((it) => (
                  <span
                    key={it.codigo}
                    className="px-2 py-0.5 rounded bg-slate-800 text-emerald-300 border border-slate-700"
                  >
                    {it.codigo}
                  </span>
                ))}
                {generatedItems.length > 8 && (
                  <span className="px-2 py-0.5 text-slate-500">...</span>
                )}
                {generatedItems.length > 4 &&
                  generatedItems.slice(-4).map((it) => (
                    <span
                      key={it.codigo}
                      className="px-2 py-0.5 rounded bg-slate-800 text-blue-300 border border-slate-700"
                    >
                      {it.codigo}
                    </span>
                  ))}
              </div>
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-xl text-sm hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || generatedItems.length === 0}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-all shadow-md hover:shadow-blue-600/20 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Cadastrando {generatedItems.length} prateleiras...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Criar {generatedItems.length} Prateleiras no Galpão</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
