'use client';

import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProofType, OccurrenceType } from '@/lib/db/types';
import { 
  Navigation, 
  MapPin, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Phone, 
  User, 
  FileText, 
  Camera, 
  PenTool, 
  RefreshCw,
  Truck
} from 'lucide-react';

export default function MotoristaRotaPage() {
  const [activeRoute, setActiveRoute] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');

  // Modais de Operação
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [occurrenceModalOpen, setOccurrenceModalOpen] = useState(false);
  const [activeStop, setActiveStop] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form Confirmação de Entrega
  const [confirmData, setConfirmData] = useState({
    tipo: 'NOME_DOCUMENTO' as ProofType,
    recebedor_nome: '',
    recebedor_documento: '',
    observacoes: '',
  });

  // Form Ocorrência
  const [occurrenceData, setOccurrenceData] = useState({
    tipo: 'CLIENTE_AUSENTE' as OccurrenceType,
    descricao: '',
  });

  const fetchDrivers = async () => {
    try {
      const res = await fetch('/api/motoristas');
      if (res.ok) {
        const data = await res.json();
        setDrivers(data);
        if (data.length > 0 && !selectedDriverId) {
          setSelectedDriverId(data[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchActiveRoute = async (driverId?: string) => {
    try {
      setLoading(true);
      const url = driverId 
        ? `/api/motorista/rota-ativa?driverId=${driverId}`
        : `/api/motorista/rota-ativa`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setActiveRoute(data);
      } else {
        setActiveRoute(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  useEffect(() => {
    if (selectedDriverId) {
      fetchActiveRoute(selectedDriverId);
    } else {
      fetchActiveRoute();
    }
  }, [selectedDriverId]);

  const handleStartStop = async (stopId: string) => {
    try {
      const res = await fetch('/api/motorista/parada', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stop_id: stopId, status: 'EM_ANDAMENTO' }),
      });
      if (res.ok) {
        fetchActiveRoute(selectedDriverId);
      }
    } catch {
      alert('Erro ao atualizar status da parada');
    }
  };

  const handleOpenConfirmModal = (stop: any) => {
    setActiveStop(stop);
    setConfirmData({
      tipo: 'NOME_DOCUMENTO',
      recebedor_nome: '',
      recebedor_documento: '',
      observacoes: '',
    });
    setConfirmModalOpen(true);
  };

  const handleOpenOccurrenceModal = (stop: any) => {
    setActiveStop(stop);
    setOccurrenceData({
      tipo: 'CLIENTE_AUSENTE',
      descricao: '',
    });
    setOccurrenceModalOpen(true);
  };

  const handleConfirmDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStop?.delivery?.id) return;
    if (!confirmData.recebedor_nome.trim() || !confirmData.recebedor_documento.trim()) {
      alert('Preencha o nome e documento do recebedor');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/entregas/${activeStop.delivery.id}/confirmar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(confirmData),
      });

      if (res.ok) {
        setConfirmModalOpen(false);
        fetchActiveRoute(selectedDriverId);
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao confirmar entrega');
      }
    } catch {
      alert('Erro de conexão');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordOccurrence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStop?.delivery?.id) return;
    if (!occurrenceData.descricao.trim()) {
      alert('Informe a descrição detalhada da ocorrência');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/entregas/${activeStop.delivery.id}/ocorrencia`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...occurrenceData,
          route_stop_id: activeStop.id,
        }),
      });

      if (res.ok) {
        setOccurrenceModalOpen(false);
        fetchActiveRoute(selectedDriverId);
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao registrar ocorrência');
      }
    } catch {
      alert('Erro de conexão');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout requiredPermission="DELIVERIES_EXECUTE">
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Header & Seletor de Motorista */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
              <Navigation className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-100">Painel de Bordo do Motorista</h1>
              <p className="text-xs text-slate-400">
                Acompanhamento e registro de entregas da viagem em tempo real
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 whitespace-nowrap">Motorista:</span>
            <select
              value={selectedDriverId}
              onChange={(e) => setSelectedDriverId(e.target.value)}
              className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nome} ({d.status})
                </option>
              ))}
            </select>
            <button
              onClick={() => fetchActiveRoute(selectedDriverId)}
              className="p-1.5 bg-slate-900 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition"
              title="Atualizar rota"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-16">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !activeRoute ? (
          <div className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-12 text-center">
            <Truck className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-slate-300">Nenhuma rota ativa para este motorista</h3>
            <p className="text-sm text-slate-400 mt-1">
              Assim que uma rota for gerada e colocada em trânsito pela expedição, as paradas aparecerão aqui automaticamente.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Status da Rota */}
            <div className="bg-slate-800/70 border border-slate-700/80 rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400">Rota Ativa:</span>
                <p className="font-mono font-bold text-slate-100 text-sm">{activeRoute.id}</p>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-400">Romaneio:</span>
                <p className="font-mono font-semibold text-blue-400 text-sm">
                  {activeRoute.manifest?.manifest_number || activeRoute.manifest_id}
                </p>
              </div>
            </div>

            {/* Lista Sequencial de Paradas */}
            <div className="space-y-3">
              {activeRoute.stops?.map((stop: any) => {
                const delivery = stop.delivery;
                const order = delivery?.order;
                const customer = delivery?.customer;
                const address = delivery?.delivery_address_snapshot;
                const isCurrent = stop.status === 'EM_ANDAMENTO';

                return (
                  <div
                    key={stop.id}
                    className={`rounded-xl border p-5 transition ${
                      isCurrent
                        ? 'bg-blue-950/30 border-blue-500/80 shadow-lg ring-1 ring-blue-500/50'
                        : stop.status === 'ENTREGUE'
                        ? 'bg-slate-900/40 border-slate-800 opacity-75'
                        : stop.status === 'OCORRENCIA'
                        ? 'bg-rose-950/20 border-rose-800/40'
                        : 'bg-slate-800/60 border-slate-700/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-9 h-9 rounded-full font-bold flex items-center justify-center shrink-0 border text-sm ${
                            isCurrent
                              ? 'bg-blue-600 text-white border-blue-400 shadow'
                              : stop.status === 'ENTREGUE'
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                              : 'bg-slate-700 text-slate-300 border-slate-600'
                          }`}
                        >
                          {stop.ordem_sequencia}
                        </span>
                        <div>
                          <h3 className="font-semibold text-slate-100 text-base leading-snug">
                            {customer?.name || 'Cliente'}
                          </h3>
                          <p className="text-xs text-blue-400 font-mono">
                            Pedido: {order?.order_number || 'PV'}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                          stop.status === 'ENTREGUE'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : stop.status === 'EM_ANDAMENTO'
                            ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20 animate-pulse'
                            : stop.status === 'OCORRENCIA'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {stop.status}
                      </span>
                    </div>

                    {/* Endereço */}
                    {address && (
                      <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800 my-3">
                        <div className="flex items-start gap-2 text-xs text-slate-300">
                          <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium text-slate-200">
                              {address.street}, {address.number}
                            </p>
                            <p className="text-slate-400">
                              {address.neighborhood} - {address.city}/{address.state} (CEP: {address.zip_code})
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {stop.observacoes && (
                      <p className="text-xs text-amber-400 italic mb-3">
                        Obs: {stop.observacoes}
                      </p>
                    )}

                    {/* Botões de Ação para o Motorista */}
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
                      {stop.status === 'PENDENTE' && (
                        <button
                          onClick={() => handleStartStop(stop.id)}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs rounded-lg transition"
                        >
                          Iniciar Deslocamento
                        </button>
                      )}

                      {(stop.status === 'EM_ANDAMENTO' || stop.status === 'PENDENTE') && (
                        <>
                          <button
                            onClick={() => handleOpenOccurrenceModal(stop)}
                            className="px-3 py-1.5 bg-rose-600/10 hover:bg-rose-600/20 text-rose-400 border border-rose-500/20 font-medium text-xs rounded-lg transition flex items-center gap-1.5"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Registrar Ocorrência
                          </button>
                          <button
                            onClick={() => handleOpenConfirmModal(stop)}
                            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs rounded-lg shadow transition flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Confirmar Entrega
                          </button>
                        </>
                      )}

                      {stop.status === 'ENTREGUE' && (
                        <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Entrega finalizada com comprovante registrado</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Modal Confirmação de Entrega (SEM MOVIMENTAR ESTOQUE) */}
        {confirmModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div className="bg-slate-800 border border-slate-700 rounded-xl w-full max-w-md overflow-hidden shadow-2xl">
              <div className="p-5 border-b border-slate-700 flex items-center justify-between">
                <h3 className="font-semibold text-slate-100 text-base flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  Comprovante de Entrega
                </h3>
                <button onClick={() => setConfirmModalOpen(false)} className="text-slate-400 hover:text-slate-200">
                  ✕
                </button>
              </div>

              <form onSubmit={handleConfirmDelivery} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Tipo de Comprovante *
                  </label>
                  <select
                    value={confirmData.tipo}
                    onChange={(e) => setConfirmData({ ...confirmData, tipo: e.target.value as ProofType })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="NOME_DOCUMENTO">Nome e Documento no Ato</option>
                    <option value="ASSINATURA">Assinatura Digital</option>
                    <option value="FOTO_CANHOTO">Foto do Canhoto Assinado</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Nome Completo do Recebedor *
                  </label>
                  <input
                    type="text"
                    required
                    value={confirmData.recebedor_nome}
                    onChange={(e) => setConfirmData({ ...confirmData, recebedor_nome: e.target.value })}
                    placeholder="Quem recebeu a mercadoria"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Documento (RG / CPF) do Recebedor *
                  </label>
                  <input
                    type="text"
                    required
                    value={confirmData.recebedor_documento}
                    onChange={(e) => setConfirmData({ ...confirmData, recebedor_documento: e.target.value })}
                    placeholder="Documento apresentado"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Observações da Entrega
                  </label>
                  <textarea
                    rows={2}
                    value={confirmData.observacoes}
                    onChange={(e) => setConfirmData({ ...confirmData, observacoes: e.target.value })}
                    placeholder="Recebido na portaria, conferido pelo almoxarife, etc."
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-700">
                  <button
                    type="button"
                    onClick={() => setConfirmModalOpen(false)}
                    className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm rounded-lg transition"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm rounded-lg transition disabled:opacity-50"
                  >
                    {submitting ? 'Salvando...' : 'Concluir Entrega'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Registrar Ocorrência */}
        {occurrenceModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div className="bg-slate-800 border border-slate-700 rounded-xl w-full max-w-md overflow-hidden shadow-2xl">
              <div className="p-5 border-b border-slate-700 flex items-center justify-between">
                <h3 className="font-semibold text-slate-100 text-base flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-400" />
                  Registrar Ocorrência na Entrega
                </h3>
                <button onClick={() => setOccurrenceModalOpen(false)} className="text-slate-400 hover:text-slate-200">
                  ✕
                </button>
              </div>

              <form onSubmit={handleRecordOccurrence} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Motivo da Ocorrência *
                  </label>
                  <select
                    value={occurrenceData.tipo}
                    onChange={(e) => setOccurrenceData({ ...occurrenceData, tipo: e.target.value as OccurrenceType })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="CLIENTE_AUSENTE">Cliente Ausente</option>
                    <option value="ENDERECO_NAO_ENCONTRADO">Endereço Não Localizado</option>
                    <option value="RECUSA_MERCADORIA">Recusa da Mercadoria</option>
                    <option value="ESTABELECIMENTO_FECHADO">Estabelecimento Fechado</option>
                    <option value="FALHA_VEICULO">Falha Mecânica no Veículo</option>
                    <option value="OUTRO">Outro Motivo</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Descrição Detalhada do Ocorrido *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={occurrenceData.descricao}
                    onChange={(e) => setOccurrenceData({ ...occurrenceData, descricao: e.target.value })}
                    placeholder="Descreva o que aconteceu para auditoria e tratativa..."
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-700">
                  <button
                    type="button"
                    onClick={() => setOccurrenceModalOpen(false)}
                    className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm rounded-lg transition"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-medium text-sm rounded-lg transition disabled:opacity-50"
                  >
                    {submitting ? 'Registrando...' : 'Registrar Ocorrência'}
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
