'use client';

import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Driver, Carrier } from '@/lib/db/types';
import { 
  UserCheck, 
  Plus, 
  Search, 
  Phone, 
  CreditCard, 
  Calendar, 
  Truck, 
  CheckCircle2, 
  XCircle, 
  Edit2, 
  RefreshCw,
  AlertCircle
} from 'lucide-react';

export default function MotoristasPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [carriers, setCarriers] = useState<Carrier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [todayStr, setTodayStr] = useState('');

  const [formData, setFormData] = useState({
    nome: '',
    cpf: '',
    cnh: '',
    cnh_categoria: 'B',
    cnh_validade: '',
    telefone: '',
    carrier_id: '',
    observacoes: '',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [driversRes, carriersRes] = await Promise.all([
        fetch('/api/motoristas'),
        fetch('/api/transportadoras'),
      ]);
      if (driversRes.ok) setDrivers(await driversRes.json());
      if (carriersRes.ok) setCarriers(await carriersRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setTodayStr(new Date().toISOString().slice(0, 10));
    fetchData();
  }, []);

  const handleOpenModal = (driver?: Driver) => {
    if (driver) {
      setEditingDriver(driver);
      setFormData({
        nome: driver.nome,
        cpf: driver.cpf,
        cnh: driver.cnh,
        cnh_categoria: driver.cnh_categoria,
        cnh_validade: driver.cnh_validade,
        telefone: driver.telefone,
        carrier_id: driver.carrier_id || '',
        observacoes: driver.observacoes || '',
      });
    } else {
      setEditingDriver(null);
      setFormData({
        nome: '',
        cpf: '',
        cnh: '',
        cnh_categoria: 'B',
        cnh_validade: '',
        telefone: '',
        carrier_id: '',
        observacoes: '',
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nome.trim() || !formData.cpf.trim() || !formData.cnh.trim() || !formData.cnh_validade) {
      alert('Preencha os campos obrigatórios');
      return;
    }

    try {
      setSaving(true);
      const url = editingDriver ? `/api/motoristas/${editingDriver.id}` : '/api/motoristas';
      const method = editingDriver ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          carrier_id: formData.carrier_id || undefined,
        }),
      });

      if (res.ok) {
        setModalOpen(false);
        fetchData();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao salvar motorista');
      }
    } catch {
      alert('Erro de conexão');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (driver: Driver) => {
    const newStatus = driver.status === 'INATIVO' ? 'DISPONIVEL' : 'INATIVO';
    if (!confirm(`Deseja alterar status de "${driver.nome}" para ${newStatus}?`)) return;

    try {
      const res = await fetch(`/api/motoristas/${driver.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) fetchData();
    } catch {
      alert('Erro ao atualizar status');
    }
  };

  const filteredDrivers = drivers.filter((d) => {
    const term = search.toLowerCase();
    return (
      d.nome.toLowerCase().includes(term) ||
      d.cpf.includes(term) ||
      d.cnh.includes(term)
    );
  });

  return (
    <AppLayout requiredPermission="DRIVERS_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-7 h-7 text-[#FF5F15]" />
              Motoristas & Condutores
            </h1>
            <p className="text-sm text-slate-500">
              Gestão da equipe de entregas, CNHs e disponibilidades em rotas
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
              Novo Motorista
            </button>
          </div>
        </div>

        {/* Busca */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nome, CPF ou número da CNH..."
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
        ) : filteredDrivers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs">
            <UserCheck className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-800">Nenhum motorista encontrado</h3>
            <p className="text-sm text-slate-500 mt-1">
              {search ? 'Nenhum resultado corresponde à sua pesquisa.' : 'Cadastre motoristas com CNH válida para vincular a rotas.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDrivers.map((driver) => {
              const carrier = carriers.find((c) => c.id === driver.carrier_id);
              const isExpired = todayStr ? driver.cnh_validade < todayStr : false;

              return (
                <div
                  key={driver.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition flex flex-col justify-between shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <h3 className="font-bold text-slate-900 text-lg leading-snug">
                          {driver.nome}
                        </h3>
                        <p className="text-xs text-slate-500 font-mono">CPF: {driver.cpf}</p>
                      </div>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-bold border ${
                          driver.status === 'DISPONIVEL'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : driver.status === 'EM_ROTA'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200 animate-pulse'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {driver.status === 'EM_ROTA' ? 'EM ROTA' : driver.status}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs text-slate-700 border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                          <span>CNH: {driver.cnh} (Cat. {driver.cnh_categoria})</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span className={isExpired ? 'text-rose-600 font-bold flex items-center gap-1' : ''}>
                          Validade: {new Date(driver.cnh_validade).toLocaleDateString('pt-BR')}
                          {isExpired && <AlertCircle className="w-3.5 h-3.5 text-rose-600" />}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{driver.telefone}</span>
                      </div>

                      {carrier && (
                        <div className="flex items-center gap-2 text-blue-600 font-medium">
                          <Truck className="w-3.5 h-3.5" />
                          <span className="truncate">Transportadora: {carrier.razao_social}</span>
                        </div>
                      )}

                      {driver.observacoes && (
                        <p className="text-slate-500 italic text-xs pt-1 line-clamp-2">
                          &ldquo;{driver.observacoes}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 mt-4">
                    <button
                      onClick={() => handleOpenModal(driver)}
                      className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-slate-900 rounded-lg transition border border-slate-200 cursor-pointer"
                      title="Editar"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {driver.status !== 'EM_ROTA' && (
                      <button
                        onClick={() => handleToggleStatus(driver)}
                        className={`p-1.5 hover:bg-slate-100 rounded-lg transition border border-slate-200 cursor-pointer ${
                          driver.status === 'INATIVO' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                        title={driver.status === 'INATIVO' ? 'Tornar Disponível' : 'Inativar'}
                      >
                        {driver.status === 'INATIVO' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      </button>
                    )}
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
                  {editingDriver ? 'Editar Motorista' : 'Novo Motorista'}
                </h3>
                <button
                  onClick={() => setModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSave} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      CPF *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.cpf}
                      onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
                      placeholder="000.000.000-00"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Telefone / WhatsApp *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.telefone}
                      onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                      placeholder="(00) 00000-0000"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Número CNH *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.cnh}
                      onChange={(e) => setFormData({ ...formData, cnh: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Categoria *
                    </label>
                    <select
                      value={formData.cnh_categoria}
                      onChange={(e) => setFormData({ ...formData, cnh_categoria: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
                    >
                      <option value="A">A (Moto)</option>
                      <option value="B">B (Carro / Utilitário)</option>
                      <option value="C">C (Caminhão Toco)</option>
                      <option value="D">D (Van / Ônibus)</option>
                      <option value="E">E (Carreta / Articulado)</option>
                      <option value="AB">AB</option>
                      <option value="AC">AC</option>
                      <option value="AD">AD</option>
                      <option value="AE">AE</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Validade CNH *
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.cnh_validade}
                      onChange={(e) => setFormData({ ...formData, cnh_validade: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Transportadora (Opcional se for frota própria)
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
                    Observações Operacionais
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
                    {saving ? 'Salvando...' : 'Salvar Motorista'}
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
