'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import QRCode from 'qrcode';
import { 
  X, 
  Printer, 
  QrCode, 
  Barcode, 
  Layers, 
  Filter, 
  CheckSquare, 
  Square, 
  Settings2, 
  FileText, 
  Download,
  AlertCircle
} from 'lucide-react';
import { calculateCheckDigit, parseLocationComponents } from '@/lib/wms/locationUtils';
import { LocationType } from '@/lib/db/types';

interface LocationItem {
  id: string;
  codigo: string;
  nome: string;
  tipo: LocationType;
  descricao?: string;
  status: 'ATIVO' | 'INATIVO';
}

interface PrintLocationLabelsModalProps {
  isOpen: boolean;
  onClose: () => void;
  warehouseName: string;
  warehouseCode: string;
  locations: LocationItem[];
}

export function PrintLocationLabelsModal({
  isOpen,
  onClose,
  warehouseName,
  warehouseCode,
  locations,
}: PrintLocationLabelsModalProps) {
  const [selectedFormat, setSelectedFormat] = useState<'termica' | 'a4'>('termica');
  const [filterRua, setFilterRua] = useState<string>('all');
  const [filterTipo, setFilterTipo] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [qrCodes, setQrCodes] = useState<Record<string, string>>({});
  const [generatingQr, setGeneratingQr] = useState(false);

  // Ruas únicas disponíveis para filtro
  const availableRuas = useMemo(() => {
    const ruas = new Set<string>();
    locations.forEach((l) => {
      const parts = l.codigo.split(/[-_/.]/);
      if (parts[0]) ruas.add(parts[0]);
    });
    return Array.from(ruas).sort();
  }, [locations]);

  // Lista filtrada
  const filteredLocations = useMemo(() => {
    return locations.filter((loc) => {
      const parts = loc.codigo.split(/[-_/.]/);
      const locRua = parts[0] || '';
      const matchRua = filterRua === 'all' || locRua === filterRua;
      const matchTipo = filterTipo === 'all' || loc.tipo === filterTipo;
      return matchRua && matchTipo;
    });
  }, [locations, filterRua, filterTipo]);

  // Inicializar seleção com todos os filtrados
  useEffect(() => {
    if (isOpen) {
      setSelectedIds(new Set(filteredLocations.map((l) => l.id)));
    }
  }, [isOpen, filterRua, filterTipo]);

  // Gerar QR codes para os selecionados
  useEffect(() => {
    let isCancelled = false;

    async function generateQrs() {
      const toGenerate = filteredLocations.filter((l) => selectedIds.has(l.id));
      if (toGenerate.length === 0) return;

      setGeneratingQr(true);
      const newMap: Record<string, string> = {};

      for (const loc of toGenerate) {
        if (isCancelled) break;
        try {
          // Conteúdo do QR Code é o código exato da localização
          const dataUrl = await QRCode.toDataURL(loc.codigo, {
            errorCorrectionLevel: 'M',
            margin: 1,
            width: 140,
            color: {
              dark: '#000000',
              light: '#ffffff',
            },
          });
          newMap[loc.id] = dataUrl;
        } catch (err) {
          console.error('Erro ao gerar QR code:', err);
        }
      }

      if (!isCancelled) {
        setQrCodes((prev) => ({ ...prev, ...newMap }));
        setGeneratingQr(false);
      }
    }

    if (isOpen && selectedIds.size > 0) {
      generateQrs();
    }

    return () => {
      isCancelled = true;
    };
  }, [isOpen, selectedIds, filteredLocations]);

  if (!isOpen) return null;

  const handleSelectAll = () => {
    if (selectedIds.size === filteredLocations.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredLocations.map((l) => l.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handlePrint = () => {
    window.print();
  };

  const activeForPrint = filteredLocations.filter((l) => selectedIds.has(l.id));

  return (
    <>
      {/* Modal na Tela (ocultado durante a impressão via CSS) */}
      <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 print:hidden overflow-y-auto">
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400">
                <Printer className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-white">
                  Impressão de Etiquetas de Prateleira
                </h3>
                <p className="text-xs text-slate-300">
                  Etiquetas com QR Code, Código de Barras e Código de Checagem • Depósito{' '}
                  <strong className="text-blue-200">{warehouseName} ({warehouseCode})</strong>
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Barra de Controle e Filtros */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 shrink-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Formato da Etiqueta */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Formato de Impressão:
                </span>
                <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shadow-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedFormat('termica')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
                      selectedFormat === 'termica'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Barcode className="w-3.5 h-3.5" />
                    <span>Térmica Zebra / Bobina (100x50mm)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedFormat('a4')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
                      selectedFormat === 'a4'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Folha Adesiva A4 (Pimaco)</span>
                  </button>
                </div>
              </div>

              {/* Botão Principal de Disparo da Impressão */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  {selectedIds.size === filteredLocations.length ? (
                    <>
                      <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                      <span>Desmarcar Todos</span>
                    </>
                  ) : (
                    <>
                      <Square className="w-3.5 h-3.5 text-slate-400" />
                      <span>Marcar Todos ({filteredLocations.length})</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  disabled={activeForPrint.length === 0}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir {activeForPrint.length} Etiquetas</span>
                </button>
              </div>
            </div>

            {/* Filtros por Rua e Tipo */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-600 font-medium">Filtrar por Rua:</span>
                <select
                  value={filterRua}
                  onChange={(e) => setFilterRua(e.target.value)}
                  className="text-xs border border-slate-300 rounded-md px-2.5 py-1 bg-white text-slate-800"
                >
                  <option value="all">Todas as Ruas ({availableRuas.length})</option>
                  {availableRuas.map((rua) => (
                    <option key={rua} value={rua}>
                      Rua {rua}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-600 font-medium">Tipo:</span>
                <select
                  value={filterTipo}
                  onChange={(e) => setFilterTipo(e.target.value)}
                  className="text-xs border border-slate-300 rounded-md px-2.5 py-1 bg-white text-slate-800"
                >
                  <option value="all">Todos os Tipos</option>
                  <option value="separacao">Fácil Acesso (Chão)</option>
                  <option value="armazenagem">Estoque Alto (Reserva)</option>
                </select>
              </div>

              <div className="text-xs text-slate-400 ml-auto">
                Mostrando <strong className="text-slate-700">{filteredLocations.length}</strong> endereços (
                <strong className="text-blue-600">{activeForPrint.length}</strong> selecionados para impressão).
              </div>
            </div>
          </div>

          {/* Área de Pré-Visualização das Etiquetas na Tela */}
          <div className="p-6 overflow-y-auto flex-1 bg-slate-100">
            {activeForPrint.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium">Nenhuma localização selecionada para impressão.</p>
                <p className="text-xs text-slate-400 mt-1">
                  Selecione pelo menos um endereço ou ajuste os filtros acima.
                </p>
              </div>
            ) : (
              <div
                className={
                  selectedFormat === 'termica'
                    ? 'grid grid-cols-1 sm:grid-cols-2 gap-4'
                    : 'grid grid-cols-2 sm:grid-cols-3 gap-3'
                }
              >
                {activeForPrint.map((loc) => {
                  const checkDigit = calculateCheckDigit(loc.codigo);
                  const parsed = parseLocationComponents(loc.codigo);
                  const isPicking = loc.tipo === 'separacao';
                  const isChecked = selectedIds.has(loc.id);

                  return (
                    <div
                      key={loc.id}
                      onClick={() => toggleSelect(loc.id)}
                      className={`relative bg-white rounded-xl border-2 p-3 transition-all cursor-pointer shadow-xs select-none hover:border-blue-500 ${
                        isChecked ? 'border-blue-600 ring-2 ring-blue-500/20' : 'border-slate-200 opacity-60'
                      }`}
                    >
                      {/* Checkbox de seleção */}
                      <div className="absolute top-2 right-2">
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-blue-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-300" />
                        )}
                      </div>

                      {/* Header da Etiqueta */}
                      <div className="flex items-center justify-between border-b border-slate-900 pb-1.5 mb-2 pr-6">
                        <div>
                          <div className="text-[10px] font-mono font-black text-slate-900 tracking-wider uppercase">
                            OMNISTOCK · {warehouseCode}
                          </div>
                          <div className="text-[9px] font-semibold text-slate-600">
                            {parsed.rotuloCurto}
                          </div>
                        </div>
                        {/* Check-Digit destacado */}
                        <div className="flex flex-col items-center">
                          <span className="text-[8px] font-mono text-slate-500 uppercase leading-none">CHK</span>
                          <span className="font-mono text-xs font-black bg-slate-900 text-white px-1.5 py-0.5 rounded leading-none">
                            {checkDigit}
                          </span>
                        </div>
                      </div>

                      {/* Conteúdo Principal: QR Code + Código Gigante */}
                      <div className="flex items-center gap-3">
                        <div className="shrink-0 bg-white p-1 border border-slate-300 rounded-md">
                          {qrCodes[loc.id] ? (
                            <img
                              src={qrCodes[loc.id]}
                              alt={`QR ${loc.codigo}`}
                              className="w-16 h-16 object-contain"
                            />
                          ) : (
                            <div className="w-16 h-16 bg-slate-100 flex items-center justify-center text-slate-400">
                              <QrCode className="w-8 h-8 animate-pulse" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                            Endereço Físico
                          </div>
                          <div className="font-mono text-xl font-black text-slate-950 tracking-tight truncate">
                            {loc.codigo}
                          </div>
                          <div className="mt-1">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                                isPicking
                                  ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                  : 'bg-blue-100 text-blue-900 border border-blue-200'
                              }`}
                            >
                              {isPicking ? '● FÁCIL ACESSO (CHÃO)' : '▲ ESTOQUE ALTO (RESERVA)'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Simulação de Código de Barras 1D no rodapé */}
                      <div className="mt-2.5 pt-1.5 border-t border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-0.5 h-4 opacity-80">
                          {/* Barras decorativas de simulação de code-128 */}
                          {[2, 1, 3, 1, 2, 4, 1, 2, 3, 1, 2, 1, 3, 2, 1, 4, 1, 2, 3, 1, 2].map((w, idx) => (
                            <div
                              key={idx}
                              style={{ width: `${w * 1.5}px` }}
                              className="h-full bg-slate-900"
                            />
                          ))}
                        </div>
                        <span className="font-mono text-[9px] text-slate-600 font-semibold">
                          *{loc.codigo}*
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-3 border-t border-slate-200 flex items-center justify-between bg-white shrink-0">
            <span className="text-xs text-slate-500">
              Dica: Durante a impressão, selecione <strong className="text-slate-700">"Sem margens"</strong> nas configurações do navegador.
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-xl text-xs hover:bg-slate-50 transition-colors"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={activeForPrint.length === 0}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Etiquetas</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ÁREA EXCLUSIVA PARA IMPRESSÃO (Visível apenas em @media print) */}
      <div className="hidden print:block w-full">
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            body {
              background: white !important;
              color: black !important;
              margin: 0 !important;
              padding: 0 !important;
            }
            @page {
              size: ${selectedFormat === 'termica' ? '100mm 50mm' : 'A4 portrait'};
              margin: ${selectedFormat === 'termica' ? '0mm' : '8mm'};
            }
            .print-page-break {
              page-break-after: always;
              break-after: page;
            }
          }
        `}} />

        {selectedFormat === 'termica' ? (
          // FORMATO 1: Bobina Térmica Zebra / Argox (100mm x 50mm)
          <div>
            {activeForPrint.map((loc) => {
              const checkDigit = calculateCheckDigit(loc.codigo);
              const parsed = parseLocationComponents(loc.codigo);
              const isPicking = loc.tipo === 'separacao';

              return (
                <div
                  key={`print-${loc.id}`}
                  className="print-page-break w-[100mm] h-[50mm] p-2 flex flex-col justify-between border border-black box-border font-sans"
                  style={{ width: '100mm', height: '49mm', pageBreakAfter: 'always' }}
                >
                  {/* Topo da Etiqueta */}
                  <div className="flex items-center justify-between border-b-2 border-black pb-0.5">
                    <div>
                      <div className="text-[10px] font-mono font-black tracking-wider uppercase">
                        OMNISTOCK WMS · {warehouseCode}
                      </div>
                      <div className="text-[8px] font-bold text-gray-700">
                        {parsed.rotuloCurto}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 border-2 border-black px-1 rounded">
                      <span className="text-[8px] font-mono font-bold">CHK:</span>
                      <span className="font-mono text-sm font-black">{checkDigit}</span>
                    </div>
                  </div>

                  {/* Miolo: QR Code + Código Grande */}
                  <div className="flex items-center gap-3 my-auto">
                    {qrCodes[loc.id] && (
                      <img
                        src={qrCodes[loc.id]}
                        alt={`QR ${loc.codigo}`}
                        className="w-[28mm] h-[28mm] object-contain shrink-0"
                      />
                    )}
                    <div className="flex-1">
                      <div className="text-[8px] uppercase font-bold text-gray-600">
                        LOCALIZAÇÃO FÍSICA
                      </div>
                      <div className="font-mono text-2xl font-black tracking-tight leading-none text-black">
                        {loc.codigo}
                      </div>
                      <div className="mt-1">
                        <span className="inline-block border border-black px-1.5 py-0.5 text-[8px] font-black uppercase">
                          {isPicking ? '★ FÁCIL ACESSO (CHÃO)' : '▲ ESTOQUE ALTO (RESERVA)'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Rodapé: Código de Barras e Texto */}
                  <div className="flex items-center justify-between border-t border-black pt-0.5 text-[8px] font-mono">
                    <span className="font-bold">*{loc.codigo}*</span>
                    <span>{loc.nome}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          // FORMATO 2: Folha Adesiva A4 (Grade de Etiquetas)
          <div className="grid grid-cols-2 gap-3 p-4">
            {activeForPrint.map((loc) => {
              const checkDigit = calculateCheckDigit(loc.codigo);
              const parsed = parseLocationComponents(loc.codigo);
              const isPicking = loc.tipo === 'separacao';

              return (
                <div
                  key={`print-a4-${loc.id}`}
                  className="p-3 border-2 border-black rounded-lg flex flex-col justify-between h-[45mm] box-border"
                >
                  <div className="flex items-center justify-between border-b border-black pb-1">
                    <span className="text-[9px] font-mono font-black uppercase">
                      OMNISTOCK · {warehouseCode}
                    </span>
                    <span className="text-[9px] font-mono font-black border border-black px-1 rounded">
                      CHK: {checkDigit}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 my-1">
                    {qrCodes[loc.id] && (
                      <img
                        src={qrCodes[loc.id]}
                        alt={`QR ${loc.codigo}`}
                        className="w-16 h-16 object-contain shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-mono text-lg font-black tracking-tight truncate">
                        {loc.codigo}
                      </div>
                      <div className="text-[9px] font-semibold text-gray-700">
                        {parsed.rotuloCurto}
                      </div>
                      <span className="inline-block border border-black px-1 text-[8px] font-black uppercase mt-1">
                        {isPicking ? 'FÁCIL ACESSO' : 'ESTOQUE ALTO'}
                      </span>
                    </div>
                  </div>

                  <div className="text-[8px] font-mono text-right text-gray-600">
                    *{loc.codigo}*
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
