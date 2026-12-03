"use client";

import React, { useMemo, useState } from "react";
import { AlertCircle, ArrowRight, GraduationCap, X } from "lucide-react";
import type { Student } from "@/types/library";

interface ClassPromotionModalProps {
  students: Student[];
  onClose: () => void;
  onExecute: (params: {
    fromClass: string;
    action: "promote" | "graduate";
    toClass?: string;
  }) => Promise<{ affectedCount: number }>;
  onSuccessMessage: (msg: string) => void;
}

export default function ClassPromotionModal({
  students,
  onClose,
  onExecute,
  onSuccessMessage,
}: ClassPromotionModalProps) {
  const activeClassGroups = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of students) {
      if (!s.active) continue;
      const cls = s.className.trim();
      map.set(cls, (map.get(cls) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([className, count]) => ({ className, count }))
      .sort((a, b) => a.className.localeCompare(b.className));
  }, [students]);

  const [fromClass, setFromClass] = useState<string>(
    activeClassGroups[0]?.className ?? ""
  );
  const [action, setAction] = useState<"promote" | "graduate">("promote");
  const [toClass, setToClass] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCount =
    activeClassGroups.find((g) => g.className === fromClass)?.count ?? 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromClass) {
      setError("Pilih kelas asal terlebih dahulu");
      return;
    }
    if (action === "promote" && !toClass.trim()) {
      setError("Isi nama kelas tujuan");
      return;
    }
    if (action === "promote" && toClass.trim() === fromClass) {
      setError("Kelas tujuan tidak boleh sama dengan kelas asal");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const { affectedCount } = await onExecute({
        fromClass,
        action,
        toClass: toClass.trim(),
      });
      if (action === "promote") {
        onSuccessMessage(
          `${affectedCount} siswa dipindahkan dari ${fromClass} ke ${toClass.trim()}`
        );
      } else {
        onSuccessMessage(
          `${affectedCount} siswa kelas ${fromClass} ditandai lulus (nonaktif)`
        );
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses perubahan kelas"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1b16]/45 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#1f1b16]/12 bg-[#fdfcf9] p-6 shadow-[0_8px_24px_rgba(31,27,22,0.16)]">
        <div className="flex items-center justify-between border-b border-[#1f1b16]/8 pb-4">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="h-5 w-5 text-[#0f5c4d]" />
            <div>
              <h3 className="text-base font-medium text-[#1f1b16]">
                Kenaikan kelas & kelulusan massal
              </h3>
              <p className="text-xs text-[#7b7266]">
                Pindahkan satu kelas sekaligus atau nonaktifkan kelas yang lulus
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7b7266] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {activeClassGroups.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#7b7266]">
            Belum ada kelas dengan siswa aktif
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-[#b91c1c]/20 bg-[#b91c1c]/6 px-3 py-2 text-xs text-[#b91c1c]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#5e554a]">
                Pilih kelas asal
              </label>
              <select
                value={fromClass}
                onChange={(e) => setFromClass(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
              >
                {activeClassGroups.map((g) => (
                  <option key={g.className} value={g.className}>
                    {g.className} ({g.count} siswa aktif)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#5e554a]">
                Jenis tindakan
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAction("promote")}
                  className={`flex flex-col items-start rounded-lg border p-3 text-left transition-colors duration-150 ${
                    action === "promote"
                      ? "border-[#0f5c4d] bg-[#0f5c4d]/5"
                      : "border-[#1f1b16]/12 bg-[#fdfcf9] hover:bg-[#f7f5f0]"
                  }`}
                >
                  <span className="text-xs font-medium text-[#1f1b16]">
                    Naikkan / pindah kelas
                  </span>
                  <span className="mt-0.5 text-xs text-[#7b7266]">
                    Contoh: VII A → VIII A
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setAction("graduate")}
                  className={`flex flex-col items-start rounded-lg border p-3 text-left transition-colors duration-150 ${
                    action === "graduate"
                      ? "border-[#0f5c4d] bg-[#0f5c4d]/5"
                      : "border-[#1f1b16]/12 bg-[#fdfcf9] hover:bg-[#f7f5f0]"
                  }`}
                >
                  <span className="text-xs font-medium text-[#1f1b16]">
                    Luluskan (nonaktifkan)
                  </span>
                  <span className="mt-0.5 text-xs text-[#7b7266]">
                    Riwayat pinjam tetap tersimpan
                  </span>
                </button>
              </div>
            </div>

            {action === "promote" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#5e554a]">
                  Nama kelas tujuan *
                </label>
                <input
                  type="text"
                  required
                  value={toClass}
                  onChange={(e) => setToClass(e.target.value)}
                  placeholder="Contoh: VIII A"
                  className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                />
              </div>
            )}

            <div className="rounded-lg border border-[#1f1b16]/10 bg-[#f7f5f0] p-3 text-xs text-[#5e554a]">
              {action === "promote" ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <strong className="tabular font-medium text-[#1f1b16]">
                    {selectedCount} siswa
                  </strong>
                  <span>akan dipindahkan:</span>
                  <span className="catalog-tag">{fromClass}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#7b7266]" />
                  <span className="catalog-tag">{toClass.trim() || "..."}</span>
                </div>
              ) : (
                <p>
                  <strong className="tabular font-medium text-[#1f1b16]">
                    {selectedCount} siswa
                  </strong>{" "}
                  di kelas <span className="catalog-tag">{fromClass}</span> akan
                  dinonaktifkan sebagai alumni/lulus dan tidak bisa meminjam
                  buku baru.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-4 text-sm font-medium text-[#5e554a] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving || selectedCount === 0}
                className="h-9 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b] disabled:opacity-50"
              >
                {saving
                  ? "Memproses"
                  : action === "promote"
                    ? "Pindahkan kelas"
                    : "Luluskan kelas"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
