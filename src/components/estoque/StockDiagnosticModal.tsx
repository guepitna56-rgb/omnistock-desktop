'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck, 
  Warehouse, 
  Boxes, 
  Clock, 
  User, 
  FileText, 
  ShoppingBag,
  Activity,
  Zap,
  ArrowRight,
  ExternalLink,
  Printer
} from 'lucide-react';
import { ProductDiagnosticReport } from '@/lib/db/stock-forensic-diagnostic';

interface StockDiagnosticModalProps {
  productId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenQuickOp?: (productId: string) => void;
}

export function StockDiagnosticModal({
  productId,
  isOpen,
  onClose,
  onOpenQuickOp,
}: StockDiagnosticModalProps) {
  const [report, setReport] = useState<ProductDiagnosticReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !productId) {
      setReport(null);
      return;
    }

    setLoading(true);
    setError(null);
    fetch(`/api/estoque/diagnostico/${productId}`)
      .then((res) => {
        if (!res.ok) throw new Error('Não foi possível gerar o laudo de diagnóstico');
        return res.json();
      })
      .then((data) => {
        setReport(data.diagnostic);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isOpen, productId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl my-8 text-slate-100 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FF5F15] to-amber-500 flex items-center justify-center text-white shadow-md shadow-orange-950/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base leading-tight flex items-center gap-2">
                <span>Diagnóstico Forense de Estoque</span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Laudo em Tempo Real
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Rastreabilidade matemática e integridade com o Livro-Razão imutável
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 custom-scrollbar">
          {loading && (
            <div className="py-16 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-[#FF5F15] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-slate-400">Reconstruindo histórico de movimentações e assinaturas SHA-256...</p>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-sm flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!loading && report && (
            <>
              {/* Card do Produto & Status */}
              <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#FF7A38] bg-[#FF5F15]/10 px-2 py-0.5 rounded border border-[#FF5F15]/20">
                      {report.produto.sku}
                    </span>
                    {report.produto.codigo_barras && (
                      <span className="text-xs text-slate-400 font-mono">
                        EAN: {report.produto.codigo_barras}
                      </span>
                    )}
                  </div>
                  <h4 className="text-lg font-black text-white mt-1">
                    {report.produto.nome}
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Unidade: {report.produto.unidade} • Preço de Venda: R$ {report.produto.preco_venda.toFixed(2)} • Custo: R$ {report.produto.custo.toFixed(2)}
                  </p>
                </div>

                <div className="flex flex-col items-start sm:items-end gap-1 shrink-0">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                    report.status_diagnostico === 'INTEGRO'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : report.status_diagnostico === 'RESERVA_ATIVA'
                      ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                  }`}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{report.status_diagnostico.replace('_', ' ')}</span>
                  </span>
                  <span className="text-[11px] text-slate-400 max-w-xs text-left sm:text-right">
                    {report.mensagem_diagnostico}
                  </span>
                </div>
              </div>

              {/* Quadro de Saldos: Físico vs Disponível vs Reservado */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/50">
                  <span className="text-xs text-slate-400 font-medium block">Estoque Físico Total</span>
                  <div className="text-2xl font-black font-mono text-white mt-1">
                    {report.saldos_armazenados.fisico_total} <span className="text-xs text-slate-400 font-normal">{report.produto.unidade}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1 block">Presente fisicamente nos galpões</span>
                </div>

                <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-800/30">
                  <span className="text-xs text-emerald-400 font-medium block">Estoque Disponível para Venda</span>
                  <div className="text-2xl font-black font-mono text-emerald-300 mt-1">
                    {report.saldos_armazenados.disponivel_total} <span className="text-xs text-emerald-400 font-normal">{report.produto.unidade}</span>
                  </div>
                  <span className="text-[11px] text-emerald-500/80 mt-1 block">Livre para novos pedidos</span>
                </div>

                <div className="p-4 rounded-xl bg-blue-950/20 border border-blue-800/30">
                  <span className="text-xs text-blue-400 font-medium block">Reservado em Pedidos</span>
                  <div className="text-2xl font-black font-mono text-blue-300 mt-1">
                    {report.saldos_armazenados.reservado_total} <span className="text-xs text-blue-400 font-normal">{report.produto.unidade}</span>
                  </div>
                  <span className="text-[11px] text-blue-400/80 mt-1 block">Aguardando separação / expedição</span>
                </div>
              </div>

              {/* Pedidos com Reserva Ativa (se houver) */}
              {report.pedidos_com_reserva.length > 0 && (
                <div className="p-4 rounded-xl bg-blue-950/20 border border-blue-800/40 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-300">
                    <ShoppingBag className="w-4 h-4 text-blue-400" />
                    <span>Pedidos com Reserva Ativa deste Produto ({report.pedidos_com_reserva.length})</span>
                  </div>
                  <div className="space-y-2">
                    {report.pedidos_com_reserva.map((ped, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-700/60 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-bold text-white font-mono">{ped.order_number}</span>
                          <span className="text-slate-400 ml-2">• Cliente: {ped.customer_nome}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-blue-300">
                            {ped.quantidade_reservada} {report.produto.unidade} reservadas
                          </span>
                          <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 text-[10px] font-mono">
                            {ped.status_pedido}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Trilha do Livro-Razão Imutável (Eventos recentes com SHA-256) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#FF7A38]" />
                    <span>Últimos Eventos no Livro-Razão Imutável</span>
                  </h5>
                  <span className="text-[11px] text-slate-400">Zero movimentação invisível</span>
                </div>

                <div className="space-y-2">
                  {report.ultimos_eventos_ledger.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500 rounded-lg border border-dashed border-slate-800">
                      Nenhum evento registrado no Livro-Razão para este produto até o momento.
                    </div>
                  ) : (
                    report.ultimos_eventos_ledger.map((evt, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/60 hover:border-slate-600 transition space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-slate-400 text-[11px] font-bold">
                              {evt.event_number}
                            </span>
                            <span className="font-bold text-white">{evt.tipo_label}</span>
                            <span className="text-slate-400 text-[11px]">({evt.origem_destino})</span>
                          </div>
                          <span className={`font-mono font-black text-xs ${
                            evt.sinal === '+' ? 'text-emerald-400' : evt.sinal === '-' ? 'text-rose-400' : 'text-blue-400'
                          }`}>
                            {evt.sinal}{evt.quantidade} {report.produto.unidade}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1 border-t border-slate-700/40">
                          <div className="flex items-center gap-2">
                            <span>Operador: <strong className="text-slate-200">{evt.usuario_nome}</strong></span>
                            <span>• Motivo: {evt.motivo}</span>
                            {evt.documento && <span>• Doc: <strong className="text-slate-300 font-mono">{evt.documento}</strong></span>}
                          </div>
                          <div className="flex items-center gap-2 font-mono text-[10px]">
                            <span>Saldo: {evt.saldo_anterior} ➔ {evt.saldo_posterior}</span>
                            <span className="text-slate-400" title={`Assinatura SHA-256: ${evt.hash_auditoria}`}>
                              [{evt.hash_auditoria.slice(0, 8)}]
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Recomendações Operacionais */}
              <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/50 space-y-2">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-amber-400" />
                  <span>Diagnóstico do Sistema & Recomendações:</span>
                </span>
                <ul className="space-y-1 text-xs text-slate-300 pl-4 list-disc">
                  {report.recomendacoes.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir Laudo</span>
          </button>

          <div className="flex items-center gap-2">
            {onOpenQuickOp && report && (
              <button
                onClick={() => {
                  onClose();
                  onOpenQuickOp(report.produto.id);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] text-white text-xs font-bold hover:shadow-md transition cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>Operação Expressa</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
