'use client';

import React, { useEffect, useRef, useState } from 'react';
import { 
  X, 
  Camera, 
  Flashlight, 
  Keyboard, 
  Barcode, 
  AlertCircle, 
  CheckCircle2, 
  ScanLine 
} from 'lucide-react';
import { mobileFeedback } from '@/lib/mobile/audio';

interface MobileBarcodeScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (code: string) => void;
  title?: string;
  description?: string;
}

export function MobileBarcodeScanner({
  isOpen,
  onClose,
  onScan,
  title = 'Escanear Código de Barras',
  description = 'Aponte a câmera para a etiqueta do produto ou posição',
}: MobileBarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hasCamera, setHasCamera] = useState<boolean>(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState<string>('');
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [hasTorch, setHasTorch] = useState<boolean>(false);
  const [scanning, setScanning] = useState<boolean>(false);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<any>(null);

  // Inicializa câmera ao abrir o modal
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    let isMounted = true;

    async function startCamera() {
      setCameraError(null);
      setScanning(true);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setHasCamera(false);
        setCameraError('Câmera não suportada neste navegador.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment', // Câmera traseira do smartphone
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (!isMounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        // Verifica suporte a lanterna
        const track = stream.getVideoTracks()[0];
        const capabilities: any = track.getCapabilities ? track.getCapabilities() : {};
        if (capabilities.torch) {
          setHasTorch(true);
        }

        // Inicia detecção contínua se BarcodeDetector for nativo
        if ('BarcodeDetector' in window) {
          const BarcodeDetectorClass = (window as any).BarcodeDetector;
          const barcodeDetector = new BarcodeDetectorClass({
            formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'qr_code', 'upc_a'],
          });

          scanIntervalRef.current = setInterval(async () => {
            if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
              try {
                const barcodes = await barcodeDetector.detect(videoRef.current);
                if (barcodes.length > 0 && barcodes[0].rawValue) {
                  const detected = barcodes[0].rawValue.trim();
                  handleSuccessfulScan(detected);
                }
              } catch {
                // Continua tentando
              }
            }
          }, 200);
        }
      } catch (err: any) {
        if (!isMounted) return;
        console.warn('Erro ao acessar câmera:', err);
        setHasCamera(false);
        setCameraError('Permissão de câmera negada ou câmera ocupada.');
      }
    }

    startCamera();

    return () => {
      isMounted = false;
      stopCamera();
    };
  }, [isOpen]);

  function stopCamera() {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setTorchOn(false);
    setScanning(false);
  }

  function toggleTorch() {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (track && (track as any).applyConstraints) {
      const nextTorch = !torchOn;
      (track as any)
        .applyConstraints({
          advanced: [{ torch: nextTorch }],
        })
        .then(() => setTorchOn(nextTorch))
        .catch(() => {});
    }
  }

  function handleSuccessfulScan(code: string) {
    if (!code || !code.trim()) return;
    mobileFeedback.playSuccess();
    stopCamera();
    onScan(code.trim());
    onClose();
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleSuccessfulScan(manualCode.trim());
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between">
      {/* Top Header */}
      <div className="p-4 flex items-center justify-between bg-[#081320]/90 backdrop-blur-md border-b border-slate-800 z-10">
        <div>
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <ScanLine className="w-5 h-5 text-[#FF5F15]" />
            <span>{title}</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">{description}</p>
        </div>

        <div className="flex items-center gap-2">
          {hasTorch && (
            <button
              onClick={toggleTorch}
              className={`p-2.5 rounded-full border transition ${
                torchOn
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              <Flashlight className="w-5 h-5" />
            </button>
          )}

          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-2.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Viewfinder Câmera Central */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-black">
        {hasCamera && !cameraError ? (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover"
            />

            {/* Retículo de Mira com animação */}
            <div className="relative z-10 w-72 h-48 sm:w-80 sm:h-56 border-2 border-dashed border-[#FF5F15]/80 rounded-2xl flex items-center justify-center shadow-[0_0_50px_rgba(255,95,21,0.3)]">
              {/* Cantos destacados */}
              <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-[#FF5F15] rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-[#FF5F15] rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-[#FF5F15] rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-[#FF5F15] rounded-br-lg" />

              {/* Linha laser de escaneamento animada */}
              <div className="absolute inset-x-2 h-0.5 bg-gradient-to-r from-transparent via-[#FF5F15] to-transparent animate-pulse shadow-[0_0_15px_#FF5F15]" />

              <span className="text-[11px] font-bold text-white/90 bg-black/60 px-3 py-1 rounded-full backdrop-blur-sm pointer-events-none">
                Posicione o código aqui
              </span>
            </div>
          </>
        ) : (
          <div className="p-6 text-center max-w-sm">
            <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 mx-auto flex items-center justify-center mb-4">
              <Camera className="w-8 h-8" />
            </div>
            <h3 className="text-white font-bold text-base">Câmera Indisponível</h3>
            <p className="text-xs text-slate-400 mt-2">
              {cameraError || 'Use o campo abaixo para bipar ou digitar o código do produto/posição.'}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Bar: Digitação Manual & Teclado Touch */}
      <div className="p-4 bg-[#0B1B2D] border-t border-slate-800 z-10">
        <form onSubmit={handleManualSubmit} className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Barcode className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Digitar código de barras ou SKU..."
                className="w-full pl-11 pr-4 py-3.5 bg-[#081320] border border-slate-700 rounded-xl text-white font-mono text-sm placeholder:text-slate-500 focus:outline-none focus:border-[#FF5F15]"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={!manualCode.trim()}
              className="px-5 py-3.5 bg-[#FF5F15] hover:bg-[#EA580C] disabled:opacity-50 text-white font-bold rounded-xl text-sm transition"
            >
              Bipar
            </button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
            <span className="flex items-center gap-1">
              <Keyboard className="w-3.5 h-3.5 text-slate-500" />
              Suporta leitores bluetooth e coletor Zebra
            </span>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              className="text-[#FF7A38] font-bold"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
