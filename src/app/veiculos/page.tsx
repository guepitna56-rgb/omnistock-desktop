'use client';

import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Vehicle, Carrier, VehicleType, VehicleStatus } from '@/lib/db/types';
import { 
  Truck, 
  Plus, 
  Search, 
  Wrench, 
  CheckCircle2, 
  XCircle, 
  Edit2, 
  RefreshCw,
  Weight,
  Layers,
  Building2
} from 'lucide-react';

export default function VeiculosPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [carriers, setCarriers] = useState<Carrier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

  const [formData, setFormData] = useState({
    placa: '',
    modelo: '',
    marca: '',
    ano: 2025,
    tipo: 'CAMINHAO_TOCO' as VehicleType,
    capacidade_peso_kg: 5000,
    capacidade_volume_m3: 20,
    carrier_id: '',
    observacoes: '',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [vehiclesRes, carriersRes] = await Promise.all([
        fetch('/api/veiculos'),
        fetch('/api/transportadoras'),
      ]);
      if (vehiclesRes.ok) setVehicles(await vehiclesRes.json());
      if (carriersRes.ok) setCarriers(await carriersRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenModal = (vehicle?: Vehicle) => {
    if (vehicle) {
      setEditingVehicle(vehicle);
      setFormData({
        placa: vehicle.placa,
        modelo: vehicle.modelo,
        marca: vehicle.marca,
        ano: vehicle.ano || new Date().getFullYear(),
        tipo: vehicle.tipo,
        capacidade_peso_kg: vehicle.capacidade_peso_kg,
        capacidade_volume_m3: vehicle.capacidade_volume_m3 || 0,
        carrier_id: vehicle.carrier_id || '',
        observacoes: vehicle.observacoes || '',
      });
    } else {
      setEditingVehicle(null);
      setFormData({
        placa: '',
        modelo: '',
        marca: '',
        ano: new Date().getFullYear(),
        tipo: 'CAMINHAO_TOCO',
        capacidade_peso_kg: 5000,
        capacidade_volume_m3: 20,
        carrier_id: '',
        observacoes: '',
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.placa.trim() || !formData.modelo.trim() || !formData.marca.trim() || formData.capacidade_peso_kg <= 0) {
      alert('Preencha os campos obrigatórios e garanta que a capacidade em kg seja maior que zero');
      return;
    }

    try {
      setSaving(true);
      const url = editingVehicle ? `/api/veiculos/${editingVehicle.id}` : '/api/veiculos';
      const method = editingVehicle ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          placa: formData.placa.trim().toUpperCase(),
          carrier_id: formData.carrier_id || undefined,
        }),
      });

      if (res.ok) {
        setModalOpen(false);
        fetchData();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao salvar veículo');
      }
    } catch {
      alert('Erro de conexão');
    } finally {
      setSaving(false);
    }
  };

  const handleSetStatus = async (vehicle: Vehicle, newStatus: VehicleStatus) => {
    if (!confirm(`Deseja alterar o status do veículo ${vehicle.placa} para "${newStatus}"?`)) return;

    try {
      const res = await fetch(`/api/veiculos/${vehicle.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) fetchData();
    } catch {
      alert('Erro ao atualizar status do veículo');
    }
  };

  const filteredVehicles = vehicles.filter((v) => {
    const term = search.toLowerCase();
    return (
      v.placa.toLowerCase().includes(term) ||
      v.modelo.toLowerCase().includes(term) ||
      v.marca.toLowerCase().includes(term)
    );
  });

  return (
    <AppLayout requiredPermission="VEHICLES_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Truck className="w-7 h-7 text-[#FF5F15]" />
              Veículos & Frota
            </h1>
            <p className="text-sm text-slate-500">
              Controle de capacidade de carga, manutenção e status operacional dos veículos
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchData}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-200 transition cursor-pointer shadow-xs"
              title="Atualizar"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold rounded-xl shadow-xs transition cursor-pointer text-sm"
            >
              <Plus className="w-4 h-4" />
              Novo Veículo
            </button>
          </div>
        </div>

        {/* Busca */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por placa, modelo ou fabricante..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
            />
          </div>
        </div>

        {/* Listagem */}
        {loading ? (
          <div className="flex justify-center items-center py-12 text-slate-500">
            <div className="w-8 h-8 border-4 border-[#FF5F15] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredVehicles.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs">
            <Truck className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-800">Nenhum veículo encontrado</h3>
            <p className="text-sm text-slate-500 mt-1">
              {search ? 'Nenhum resultado corresponde à sua pesquisa.' : 'Cadastre veículos com suas respectivas capacidades de peso em kg.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredVehicles.map((vehicle) => {
              const carrier = carriers.find((c) => c.id === vehicle.carrier_id);

              return (
                <div
                  key={vehicle.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition flex flex-col justify-between shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-lg text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {vehicle.placa}
                          </span>
                          <span className="text-xs text-slate-500 font-semibold">({vehicle.tipo})</span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm mt-1">
                          {vehicle.marca} {vehicle.modelo} {vehicle.ano ? `• ${vehicle.ano}` : ''}
                        </h3>
                      </div>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-bold border ${
                          vehicle.status === 'DISPONIVEL'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : vehicle.status === 'EM_ROTA'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200 animate-pulse'
                            : vehicle.status === 'MANUTENCAO'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {vehicle.status === 'EM_ROTA' ? 'EM ROTA' : vehicle.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200 my-3">
                      <div className="flex items-center gap-2">
                        <Weight className="w-4 h-4 text-blue-600 shrink-0" />
                        <div>
                          <p className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">Capacidade Peso</p>
                          <p className="text-xs font-bold text-slate-900">
                            {vehicle.capacidade_peso_kg.toLocaleString('pt-BR')} kg
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-purple-600 shrink-0" />
                        <div>
                          <p className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">Capacidade Vol.</p>
                          <p className="text-xs font-bold text-slate-900">
                            {vehicle.capacidade_volume_m3 ? `${vehicle.capacidade_volume_m3} m³` : 'N/I'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {carrier && (
                      <div className="flex items-center gap-2 text-xs text-blue-600 font-medium mb-2">
                        <Building2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Transportadora: {carrier.razao_social}</span>
                      </div>
                    )}

                    {vehicle.observacoes && (
                      <p className="text-slate-500 italic text-xs line-clamp-2">
                        &ldquo;{vehicle.observacoes}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-4">
                    <div className="flex items-center gap-1">
                      {vehicle.status !== 'EM_ROTA' && vehicle.status !== 'MANUTENCAO' && (
                        <button
                          onClick={() => handleSetStatus(vehicle, 'MANUTENCAO')}
                          className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs rounded-lg border border-amber-200 transition flex items-center gap-1 font-semibold cursor-pointer"
                          title="Enviar para manutenção"
                        >
                          <Wrench className="w-3 h-3" />
                          Manutenção
                        </button>
                      )}
                      {vehicle.status === 'MANUTENCAO' && (
                        <button
                          onClick={() => handleSetStatus(vehicle, 'DISPONIVEL')}
                          className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs rounded-lg border border-emerald-200 transition flex items-center gap-1 font-semibold cursor-pointer"
                          title="Liberar da manutenção"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Liberar
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenModal(vehicle)}
                        className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-slate-900 rounded-lg transition border border-slate-200 cursor-pointer"
                        title="Editar"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      {vehicle.status !== 'EM_ROTA' && (
                        <button
                          onClick={() =>
                            handleSetStatus(vehicle, vehicle.status === 'INATIVO' ? 'DISPONIVEL' : 'INATIVO')
                          }
                          className={`p-1.5 hover:bg-slate-100 rounded-lg transition border border-slate-200 cursor-pointer ${
                            vehicle.status === 'INATIVO' ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                          title={vehicle.status === 'INATIVO' ? 'Tornar Disponível' : 'Inativar'}
                        >
                          {vehicle.status === 'INATIVO' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Modal de Cadastro / Edição */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
              <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-lg">
                  {editingVehicle ? 'Editar Veículo' : 'Novo Veículo'}
                </h3>
                <button
                  onClick={() => setModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSave} className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Placa do Veículo *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.placa}
                      onChange={(e) => setFormData({ ...formData, placa: e.target.value })}
                      placeholder="ABC1D23"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 uppercase focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tipo de Veículo *
                    </label>
                    <select
                      value={formData.tipo}
                      onChange={(e) => setFormData({ ...formData, tipo: e.target.value as VehicleType })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
                    >
                      <option value="MOTO">Moto</option>
                      <option value="UTILITARIO">Utilitário / Fiorino</option>
                      <option value="VAN">Van / Sprinter</option>
                      <option value="CAMINHAO_TOCO">Caminhão Toco (3/4)</option>
                      <option value="CAMINHAO_TRUCK">Caminhão Truck</option>
                      <option value="CARRETA">Carreta / Articulado</option>
                      <option value="OUTRO">Outro</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Marca / Fabricante *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.marca}
                      onChange={(e) => setFormData({ ...formData, marca: e.target.value })}
                      placeholder="Ex: Mercedes, VW, Ford"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Modelo *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.modelo}
                      onChange={(e) => setFormData({ ...formData, modelo: e.target.value })}
                      placeholder="Ex: Accelo 1016"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Ano
                    </label>
                    <input
                      type="number"
                      value={formData.ano}
                      onChange={(e) => setFormData({ ...formData, ano: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Capacidade de Carga (kg) *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={formData.capacidade_peso_kg}
                      onChange={(e) => setFormData({ ...formData, capacidade_peso_kg: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Volume Cúbico (m³)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={formData.capacidade_volume_m3}
                      onChange={(e) => setFormData({ ...formData, capacidade_volume_m3: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Transportadora (Opcional se frota própria)
                  </label>
                  <select
                    value={formData.carrier_id}
                    onChange={(e) => setFormData({ ...formData, carrier_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
                  >
                    <option value="">Frota Própria (Interno)</option>
                    {carriers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.razao_social} {c.nome_fantasia ? `(${c.nome_fantasia})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Observações
                  </label>
                  <textarea
                    rows={2}
                    value={formData.observacoes}
                    onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-lg border border-slate-200 transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold text-sm rounded-lg transition shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? 'Salvando...' : 'Salvar Veículo'}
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
