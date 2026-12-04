"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  ImagePlus,
  Keyboard,
  RefreshCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BarcodeNisIcon } from "@/components/icons/LibraryIcons";

interface BarcodeScannerProps {
  onScan: (code: string) => void;
  placeholder?: string;
  label?: string;
  buttonLabel?: string;
  readerId?: string;
  quickSamples?: { label: string; code: string }[];
}

interface CameraDevice {
  id: string;
  label: string;
}

function playBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1046.5, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.13);
  } catch {
    // Ignore audio context restriction errors
  }
}

function pickBestBackCamera(cameras: CameraDevice[]): CameraDevice | null {
  if (cameras.length === 0) return null;
  const backCameras = cameras.filter((c) =>
    /back|rear|environment|belakang/i.test(c.label)
  );
  if (backCameras.length > 0) {
    // Avoid macro/wide/depth auxiliary lenses when a main back camera is present
    const mainBack = backCameras.find(
      (c) => !/wide|ultra|macro|depth|tele|mono/i.test(c.label)
    );
    return mainBack ?? backCameras[0];
  }
  return cameras[cameras.length - 1];
}

export default function BarcodeScanner({
  onScan,
  placeholder = "Scan barcode NIS atau ketik nomor induk siswa",
  label = "Pemindai barcode NIS",
  buttonLabel = "Identifikasi NIS",
  readerId = "nis-camera-reader",
  quickSamples = [],
}: BarcodeScannerProps) {
  const [scanMode, setScanMode] = useState<"usb" | "camera">("usb");
  const [inputValue, setInputValue] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [lastScanned, setLastScanned] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const scannerInstanceRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
    scanFile: (file: File, showImage?: boolean) => Promise<string>;
  } | null>(null);
  const lastScanTimeRef = useRef<number>(0);

  const handleDetected = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;
      const now = Date.now();
      if (now - lastScanTimeRef.current < 1200 && lastScanned === code) {
        return;
      }
      lastScanTimeRef.current = now;
      setLastScanned(code);
      if (soundEnabled) playBeep();
      onScan(code);
    },
    [lastScanned, onScan, soundEnabled]
  );

  useEffect(() => {
    if (scanMode === "usb") {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [scanMode]);

  const stopCamera = useCallback(async () => {
    if (scannerInstanceRef.current) {
      try {
        await scannerInstanceRef.current.stop();
      } catch {
        // Already stopped
      }
      try {
        scannerInstanceRef.current.clear();
      } catch {
        // Ignore clear errors
      }
      scannerInstanceRef.current = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
  }, []);

  useEffect(() => {
    if (scanMode !== "camera") {
      void stopCamera();
    }
    return () => {
      void stopCamera();
    };
  }, [scanMode, stopCamera]);

  const ensureVideoAttributes = useCallback(() => {
    const container = document.getElementById(readerId);
    const video = container?.querySelector("video");
    if (video) {
      video.setAttribute("playsinline", "true");
      video.setAttribute("webkit-playsinline", "true");
      video.setAttribute("muted", "true");
      video.muted = true;
      void video.play().catch(() => {
        // Autoplay already handled by html5-qrcode
      });
    }
  }, [readerId]);

  const startCamera = async (overrideCameraId?: string) => {
    setCameraError(null);

    if (typeof window !== "undefined" && !window.isSecureContext) {
      setCameraError(
        "Akses kamera membutuhkan koneksi HTTPS. Pastikan Anda membuka aplikasi lewat alamat https://"
      );
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Browser ini tidak mendukung akses kamera. Gunakan Chrome/Safari versi terbaru atau opsi Scan dari foto."
      );
      return;
    }

    setCameraStarting(true);
    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import(
        "html5-qrcode"
      );

      await stopCamera();
      setCameraStarting(true);

      // Enumerate devices so multi-lens Android phones can switch lenses if needed
      let availableDevices: CameraDevice[] = [];
      try {
        const list = await Html5Qrcode.getCameras();
        availableDevices = list.map((d, idx) => ({
          id: d.id,
          label: d.label || `Kamera ${idx + 1}`,
        }));
        setCameras(availableDevices);
      } catch {
        // Will fall back to facingMode constraint
      }

      const targetDeviceId =
        overrideCameraId ||
        selectedCameraId ||
        pickBestBackCamera(availableDevices)?.id ||
        "";

      if (targetDeviceId) {
        setSelectedCameraId(targetDeviceId);
      }

      const scanner = new Html5Qrcode(readerId, {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.ITF,
          Html5QrcodeSupportedFormats.CODABAR,
          Html5QrcodeSupportedFormats.QR_CODE,
        ],
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true,
        },
        verbose: false,
      });

      scannerInstanceRef.current = scanner;

      const scanConfig = {
        fps: 12,
        qrbox: (viewfinderWidth: number, viewfinderHeight: number) => ({
          width: Math.max(160, Math.min(280, Math.floor(viewfinderWidth * 0.82))),
          height: Math.max(90, Math.min(140, Math.floor(viewfinderHeight * 0.42))),
        }),
      };

      const cameraSource: string | MediaTrackConstraints = targetDeviceId
        ? targetDeviceId
        : { facingMode: { ideal: "environment" } };

      try {
        await scanner.start(
          cameraSource,
          scanConfig,
          (decodedText) => {
            handleDetected(decodedText);
          },
          () => {
            // Ignore frame-by-frame decode misses
          }
        );
      } catch {
        // Fallback to generic environment constraint if specific deviceId failed
        await scanner.start(
          { facingMode: "environment" },
          scanConfig,
          (decodedText) => {
            handleDetected(decodedText);
          },
          () => {
            // Ignore frame-by-frame decode misses
          }
        );
      }

      setCameraActive(true);
      setCameraStarting(false);
      // Ensure iOS Safari / Android Chrome video element plays inline cleanly
      window.setTimeout(ensureVideoAttributes, 150);
    } catch (err) {
      setCameraActive(false);
      setCameraStarting(false);
      const raw = err instanceof Error ? err.message : "";
      if (/NotAllowedError|Permission/i.test(raw)) {
        setCameraError(
          "Izin kamera ditolak browser. Aktifkan izin kamera di pengaturan situs browser Anda lalu coba lagi."
        );
      } else if (/NotFoundError|DevicesNotFound/i.test(raw)) {
        setCameraError("Kamera tidak ditemukan pada perangkat ini.");
      } else {
        setCameraError(
          raw ||
            "Gagal membuka kamera. Coba tekan Ganti kamera atau gunakan tombol Scan dari foto."
        );
      }
    }
  };

  const handleSwitchCamera = () => {
    if (cameras.length < 2) return;
    const currentIdx = cameras.findIndex((c) => c.id === selectedCameraId);
    const nextCamera = cameras[(currentIdx + 1) % cameras.length];
    if (nextCamera) {
      void startCamera(nextCamera.id);
    }
  };

  const handleScanPhotoFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setCameraError(null);
    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import(
        "html5-qrcode"
      );
      await stopCamera();
      const tempScanner = new Html5Qrcode(readerId, {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.ITF,
          Html5QrcodeSupportedFormats.CODABAR,
          Html5QrcodeSupportedFormats.QR_CODE,
        ],
        verbose: false,
      });
      const decoded = await tempScanner.scanFile(file, false);
      tempScanner.clear();
      handleDetected(decoded);
    } catch {
      setCameraError(
        "Barcode tidak terbaca pada foto. Pastikan foto tajam, terang, dan tidak terpotong."
      );
    }
  };

  const handleUsbSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    handleDetected(inputValue);
    setInputValue("");
    inputRef.current?.focus();
  };

  return (
    <div className="surface-card rounded-xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1f1b16]/8 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f1eee7] text-[#0f5c4d]">
            <BarcodeNisIcon className="h-[18px] w-[18px]" />
          </div>
          <div>
            <h2 className="text-base font-medium text-[#1f1b16]">{label}</h2>
            <p className="text-xs text-[#7b7266]">
              USB scanner atau kamera (Code128, Code39, EAN, QR)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            title={soundEnabled ? "Matikan suara beep" : "Aktifkan suara beep"}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1f1b16]/10 bg-[#fdfcf9] px-3 text-xs font-medium text-[#5e554a] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#0f5c4d]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#7b7266]" />
            )}
            Beep
          </button>

          <div className="inline-flex rounded-lg bg-[#f1eee7] p-1">
            <button
              type="button"
              onClick={() => setScanMode("usb")}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                scanMode === "usb"
                  ? "bg-[#fdfcf9] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                  : "text-[#5e554a] hover:text-[#1f1b16]"
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" />
              USB scanner
            </button>
            <button
              type="button"
              onClick={() => setScanMode("camera")}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                scanMode === "camera"
                  ? "bg-[#fdfcf9] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                  : "text-[#5e554a] hover:text-[#1f1b16]"
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              Kamera
            </button>
          </div>
        </div>
      </div>

      {scanMode === "usb" ? (
        <form onSubmit={handleUsbSubmit} className="mt-4 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <BarcodeNisIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7b7266]" />
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={placeholder}
                autoComplete="off"
                className="tabular h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#f7f5f0] pl-10 pr-4 font-mono text-sm text-[#1f1b16] placeholder:font-sans placeholder:text-[#7b7266] focus:border-[#0f5c4d] focus:bg-[#fdfcf9] focus:outline-none focus:ring-2 focus:ring-[#0f5c4d]/15"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0f5c4d] px-5 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b]"
            >
              {buttonLabel}
            </button>
          </div>
          <p className="text-xs text-[#7b7266]">
            Arahkan kursor ke kolom di atas lalu pindai kartu pelajar dengan USB
            scanner — data terbaca otomatis saat{" "}
            <kbd className="rounded border border-[#1f1b16]/14 bg-[#f1eee7] px-1.5 py-0.5 font-mono text-xs text-[#1f1b16]">
              Enter
            </kbd>{" "}
            terkirim
          </p>
        </form>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="barcode-reader-box relative overflow-hidden rounded-xl border border-[#1f1b16]/12 bg-[#1c1a18]">
            <div id={readerId} className="min-h-60 w-full" />
            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#1c1a18]/92 p-6 text-center text-[#f1eee7]">
                <Camera className="h-8 w-8 text-[#99d5c9]" />
                <div>
                  <p className="text-sm font-medium">
                    {cameraStarting
                      ? "Membuka kamera perangkat"
                      : "Kamera pemindai siap digunakan"}
                  </p>
                  <p className="mt-1 text-xs text-[#a8a095]">
                    Arahkan barcode NIS di kartu pelajar ke dalam bingkai
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={cameraStarting}
                    onClick={() => void startCamera()}
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0f5c4d] px-4 text-xs font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b] disabled:opacity-50"
                  >
                    <Camera className="h-4 w-4" />
                    {cameraStarting ? "Menghubungkan" : "Aktifkan kamera"}
                  </button>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleScanPhotoFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-white/15"
                  >
                    <ImagePlus className="h-4 w-4" />
                    Scan dari foto
                  </button>
                </div>
              </div>
            )}
          </div>

          {cameraActive && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[#0f5c4d]">
                <span className="h-2 w-2 rounded-full bg-[#15803d]" />
                Kamera aktif — arahkan barcode ke bingkai
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {cameras.length > 1 && (
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#0f5c4d]" />
                    Ganti lensa ({cameras.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void stopCamera()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#b91c1c]/20 bg-[#b91c1c]/5 px-3 text-xs font-medium text-[#b91c1c] transition-colors duration-150 hover:bg-[#b91c1c]/10"
                >
                  <CameraOff className="h-3.5 w-3.5" />
                  Matikan
                </button>
              </div>
            </div>
          )}

          {cameraError && (
            <div className="rounded-lg border border-[#b91c1c]/20 bg-[#b91c1c]/5 px-3 py-2 text-xs text-[#b91c1c]">
              {cameraError}
            </div>
          )}
        </div>
      )}

      {lastScanned && (
        <div className="mt-4 flex items-center gap-2 text-xs text-[#15803d]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Terakhir dipindai</span>
          <span className="catalog-tag">{lastScanned}</span>
        </div>
      )}

      {quickSamples.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#1f1b16]/8 pt-4">
          <span className="text-xs text-[#7b7266]">Uji cepat NIS</span>
          {quickSamples.map((sample) => (
            <button
              key={sample.code}
              type="button"
              onClick={() => handleDetected(sample.code)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#1f1b16]/10 bg-[#f7f5f0] px-2.5 text-xs text-[#5e554a] transition-colors duration-150 hover:border-[#0f5c4d]/40 hover:bg-[#fdfcf9] hover:text-[#1f1b16]"
            >
              <span className="tabular font-mono text-[#1f1b16]">
                {sample.code}
              </span>
              <span>{sample.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
