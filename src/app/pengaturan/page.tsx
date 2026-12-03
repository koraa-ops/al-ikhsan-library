"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, ImagePlus, Save } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { compressCoverImage } from "@/lib/imageUtils";
import { useLibrary } from "@/lib/LibraryContext";
import { formatCurrency, type LibrarySettings } from "@/types/library";

export default function PengaturanPage() {
  const { settings, saveSettings } = useLibrary();
  const [form, setForm] = useState<LibrarySettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleLogoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setLogoError(null);
    try {
      const { dataUrl } = await compressCoverImage(file, 256, 256, 0.85);
      setForm((prev) => ({ ...prev, schoolLogo: dataUrl }));
    } catch (err) {
      setLogoError(
        err instanceof Error ? err.message : "Gagal memproses file logo"
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedToast(false);
    try {
      await saveSettings(form);
      setSavedToast(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div className="border-b border-[#1f1b16]/8 pb-6">
        <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#1f1b16]">
          Pengaturan perpustakaan
        </h1>
        <p className="mt-1 text-sm text-[#5e554a]">
          Atur identitas perpustakaan, logo madrasah, tarif denda, batas buku,
          dan durasi pinjam
        </p>
      </div>

      {savedToast && (
        <div className="flex items-center gap-2 rounded-xl border border-[#15803d]/20 bg-[#15803d]/6 px-4 py-3 text-sm text-[#15803d]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Pengaturan perpustakaan disimpan</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="surface-card space-y-5 rounded-xl p-6 lg:col-span-2"
        >
          {/* Logo Madrasah */}
          <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f5f0] p-4">
            <p className="text-xs font-medium text-[#5e554a]">
              Logo madrasah / perpustakaan
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <BrandMark logoUrl={form.schoolLogo} size="lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoFileChange}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-[#0f5c4d]" />
                    Unggah logo MTs
                  </button>
                  {form.schoolLogo && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, schoolLogo: "" }))
                      }
                      className="h-8 rounded-lg px-2.5 text-xs text-[#b91c1c] transition-colors duration-150 hover:bg-[#b91c1c]/8"
                    >
                      Hapus logo
                    </button>
                  )}
                </div>
                <p className="text-xs text-[#7b7266]">
                  Unggah langsung di sini atau letakkan file{" "}
                  <code>public/logo-madrasah.png</code> di folder proyek
                </p>
              </div>
            </div>
            {logoError && (
              <div className="mt-3 flex items-center gap-1.5 text-xs text-[#b91c1c]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{logoError}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#5e554a]">
                Nama perpustakaan
              </label>
              <input
                type="text"
                required
                value={form.libraryName}
                onChange={(e) =>
                  setForm({ ...form, libraryName: e.target.value })
                }
                placeholder="Lentera Ilmu"
                className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#5e554a]">
                Nama madrasah / instansi
              </label>
              <input
                type="text"
                required
                value={form.schoolName}
                onChange={(e) =>
                  setForm({ ...form, schoolName: e.target.value })
                }
                placeholder="MTs Al Ikhsan Beji"
                className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#5e554a]">
                Tarif denda / hari (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                required
                value={form.finePerDay}
                onChange={(e) =>
                  setForm({ ...form, finePerDay: Number(e.target.value) })
                }
                className="tabular h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 font-mono text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
              />
              <p className="tabular mt-1 text-xs text-[#7b7266]">
                {formatCurrency(form.finePerDay)} per hari
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#5e554a]">
                Maks. buku per siswa
              </label>
              <input
                type="number"
                min={1}
                max={20}
                required
                value={form.maxBooksPerStudent}
                onChange={(e) =>
                  setForm({
                    ...form,
                    maxBooksPerStudent: Number(e.target.value),
                  })
                }
                className="tabular h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 font-mono text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
              />
              <p className="mt-1 text-xs text-[#7b7266]">
                Pinjaman aktif bersamaan
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#5e554a]">
                Durasi pinjam default (hari)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                required
                value={form.defaultLoanDays}
                onChange={(e) =>
                  setForm({ ...form, defaultLoanDays: Number(e.target.value) })
                }
                className="tabular h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 font-mono text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
              />
              <p className="mt-1 text-xs text-[#7b7266]">
                Dipakai juga saat perpanjangan
              </p>
            </div>
          </div>

          <div className="flex justify-end border-t border-[#1f1b16]/8 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? "Menyimpan" : "Simpan pengaturan"}
            </button>
          </div>
        </form>

        <aside className="surface-card space-y-3 rounded-xl p-6">
          <h2 className="text-sm font-medium text-[#1f1b16]">
            Aturan yang berlaku
          </h2>
          <dl className="divide-y divide-[#1f1b16]/8 text-xs">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#7b7266]">Perpustakaan</dt>
              <dd className="font-medium text-[#1f1b16]">
                {settings.libraryName}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#7b7266]">Madrasah</dt>
              <dd className="font-medium text-[#1f1b16]">
                {settings.schoolName}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#7b7266]">Denda keterlambatan</dt>
              <dd className="tabular font-mono font-medium text-[#1f1b16]">
                {formatCurrency(settings.finePerDay)}/hari
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#7b7266]">Batas pinjam aktif</dt>
              <dd className="tabular font-mono font-medium text-[#1f1b16]">
                {settings.maxBooksPerStudent} buku
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#7b7266]">Durasi standar</dt>
              <dd className="tabular font-mono font-medium text-[#1f1b16]">
                {settings.defaultLoanDays} hari
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
