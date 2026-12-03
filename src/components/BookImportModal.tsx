"use client";

import React, { useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Download, Upload, X } from "lucide-react";
import {
  BOOK_CATEGORIES,
  COVER_COLORS,
  type Book,
  type BookInput,
  type BulkBookImportResult,
} from "@/types/library";

interface ParsedBookRow {
  rowNumber: number;
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  year: number;
  category: string;
  shelfCode: string;
  totalStock: number;
  status: "valid" | "existing" | "duplicate_in_file" | "incomplete";
}

interface BookImportModalProps {
  existingBooks: Book[];
  onClose: () => void;
  onImport: (inputs: BookInput[]) => Promise<BulkBookImportResult>;
  onSuccessMessage: (msg: string) => void;
}

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function normalizeIsbn(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

export default function BookImportModal({
  existingBooks,
  onClose,
  onImport,
  onSuccessMessage,
}: BookImportModalProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<ParsedBookRow[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const existingIsbnSet = useMemo(
    () => new Set(existingBooks.map((b) => normalizeIsbn(b.isbn))),
    [existingBooks]
  );

  const handleDownloadTemplate = async () => {
    const XLSX = await import("xlsx");
    const sample = [
      {
        ISBN: "978-602-033-112-6",
        Judul: "Filosofi Teras",
        Penulis: "Henry Manampiring",
        Penerbit: "Kompas",
        Tahun: 2018,
        Kategori: "Pengembangan Diri",
        "Kode Rak": "RAK-D03",
        Stok: 5,
      },
      {
        ISBN: "978-623-002-881-4",
        Judul: "Fisika Dasar SMA Kelas X",
        Penulis: "Tim Kurikulum Merdeka",
        Penerbit: "Kemendikbudristek",
        Tahun: 2023,
        Kategori: "Pelajaran",
        "Kode Rak": "RAK-P02",
        Stok: 12,
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    ws["!cols"] = [
      { wch: 20 },
      { wch: 28 },
      { wch: 22 },
      { wch: 20 },
      { wch: 8 },
      { wch: 20 },
      { wch: 12 },
      { wch: 8 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Katalog Buku");
    XLSX.writeFile(wb, "template-katalog-buku.xlsx");
  };

  const parseFile = async (file: File) => {
    setError(null);
    setFileName(file.name);
    try {
      const XLSX = await import("xlsx");
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: "array" });
      const sheetName = wb.SheetNames[0];
      if (!sheetName) {
        setError("File Excel tidak memiliki sheet");
        setRows([]);
        return;
      }

      const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], {
        header: 1,
        defval: "",
        raw: false,
      });

      const nonEmpty = matrix.filter(
        (r) =>
          Array.isArray(r) &&
          r.some((cell) => String(cell ?? "").trim() !== "")
      );

      if (nonEmpty.length === 0) {
        setError("File kosong. Isi minimal kolom ISBN dan Judul");
        setRows([]);
        return;
      }

      const firstNorm = nonEmpty[0].map((c) => normalizeHeader(String(c ?? "")));
      const findCol = (candidates: string[]) =>
        firstNorm.findIndex((h) =>
          candidates.some((cand) => h === cand || h.includes(cand))
        );

      let isbnIdx = findCol(["isbn", "kodebuku", "kode"]);
      let titleIdx = findCol(["judul", "title", "namabuku"]);
      let authorIdx = findCol(["penulis", "pengarang", "author"]);
      let publisherIdx = findCol(["penerbit", "publisher"]);
      let yearIdx = findCol(["tahun", "year"]);
      let categoryIdx = findCol(["kategori", "category"]);
      let shelfIdx = findCol(["koderak", "rak", "shelf"]);
      let stockIdx = findCol(["stok", "jumlah", "stock", "eksemplar"]);

      const hasHeader = isbnIdx !== -1 || titleIdx !== -1;
      if (!hasHeader) {
        isbnIdx = 0;
        titleIdx = 1;
        authorIdx = 2;
        publisherIdx = 3;
        yearIdx = 4;
        categoryIdx = 5;
        shelfIdx = 6;
        stockIdx = 7;
      } else {
        if (isbnIdx === -1) isbnIdx = 0;
        if (titleIdx === -1) titleIdx = 1;
      }

      const dataRows = hasHeader ? nonEmpty.slice(1) : nonEmpty;
      const seen = new Set<string>();
      const currentYear = new Date().getFullYear();

      const parsed: ParsedBookRow[] = dataRows.map((row, idx) => {
        const isbn = String(row[isbnIdx] ?? "").trim();
        const title = String(row[titleIdx] ?? "").trim();
        const author =
          authorIdx >= 0 ? String(row[authorIdx] ?? "").trim() || "Anonim" : "Anonim";
        const publisher =
          publisherIdx >= 0 ? String(row[publisherIdx] ?? "").trim() || "-" : "-";
        const rawYear = yearIdx >= 0 ? Number(row[yearIdx]) : currentYear;
        const year =
          Number.isFinite(rawYear) && rawYear >= 1900 && rawYear <= 2100
            ? Math.round(rawYear)
            : currentYear;
        const rawCat = categoryIdx >= 0 ? String(row[categoryIdx] ?? "").trim() : "";
        const category = rawCat || BOOK_CATEGORIES[0];
        const shelfCode =
          shelfIdx >= 0
            ? String(row[shelfIdx] ?? "").trim().toUpperCase() || "RAK-A01"
            : "RAK-A01";
        const rawStock = stockIdx >= 0 ? Number(row[stockIdx]) : 1;
        const totalStock =
          Number.isFinite(rawStock) && rawStock >= 1 ? Math.round(rawStock) : 1;

        const key = normalizeIsbn(isbn);
        let status: ParsedBookRow["status"] = "valid";
        if (!isbn || !title) {
          status = "incomplete";
        } else if (existingIsbnSet.has(key)) {
          status = "existing";
        } else if (seen.has(key)) {
          status = "duplicate_in_file";
        } else {
          seen.add(key);
        }

        return {
          rowNumber: (hasHeader ? 2 : 1) + idx,
          isbn,
          title,
          author,
          publisher,
          year,
          category,
          shelfCode,
          totalStock,
          status,
        };
      });

      setRows(parsed);
    } catch {
      setError("Gagal membaca file. Pastikan format .xlsx, .xls, atau .csv");
      setRows([]);
    }
  };

  const validBooks = useMemo<BookInput[]>(
    () =>
      rows
        .filter((r) => r.status === "valid")
        .map((r, idx) => ({
          isbn: r.isbn,
          title: r.title,
          author: r.author,
          publisher: r.publisher,
          year: r.year,
          category: r.category,
          shelfCode: r.shelfCode,
          totalStock: r.totalStock,
          availableStock: r.totalStock,
          coverColor:
            COVER_COLORS[(existingBooks.length + idx) % COVER_COLORS.length],
        })),
    [rows, existingBooks.length]
  );

  const handleImport = async () => {
    if (validBooks.length === 0) {
      setError("Tidak ada baris valid untuk diimport");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await onImport(validBooks);
      const skipped = rows.length - res.addedCount;
      onSuccessMessage(
        skipped > 0
          ? `Import buku selesai: ${res.addedCount} ditambahkan, ${skipped} dilewati`
          : `Import buku selesai: ${res.addedCount} judul buku ditambahkan`
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengimport katalog buku"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1b16]/45 p-4">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#1f1b16]/12 bg-[#fdfcf9] shadow-[0_8px_24px_rgba(31,27,22,0.16)]">
        <div className="flex items-center justify-between border-b border-[#1f1b16]/8 px-6 py-4">
          <div>
            <h3 className="text-base font-medium text-[#1f1b16]">
              Import katalog buku via Excel
            </h3>
            <p className="mt-0.5 text-xs text-[#7b7266]">
              Unggah file .xlsx, .xls, atau .csv dengan kolom ISBN, Judul,
              Penulis, Penerbit, Tahun, Kategori, Kode Rak, Stok
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7b7266] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-[#b91c1c]/20 bg-[#b91c1c]/6 px-3 py-2 text-xs text-[#b91c1c]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#1f1b16]/10 bg-[#f7f5f0] p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-medium text-[#1f1b16]">
                Template katalog buku (.xlsx)
              </p>
              <p className="mt-0.5 text-xs text-[#7b7266]">
                Kolom wajib: ISBN dan Judul (kolom lainnya opsional)
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
            >
              <Download className="h-3.5 w-3.5 text-[#0f5c4d]" />
              Unduh template
            </button>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void parseFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center transition-colors duration-150 ${
              isDragging
                ? "border-[#0f5c4d] bg-[#0f5c4d]/5"
                : "border-[#1f1b16]/20 bg-[#f7f5f0]/70 hover:border-[#0f5c4d]/50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void parseFile(file);
                e.target.value = "";
              }}
              className="hidden"
            />
            <Upload className="h-6 w-6 text-[#0f5c4d]" />
            <p className="mt-3 text-sm font-medium text-[#1f1b16]">
              {fileName
                ? `File dipilih: ${fileName}`
                : "Pilih file Excel katalog buku atau seret ke sini"}
            </p>
            <p className="mt-1 text-xs text-[#7b7266]">
              Format .xlsx, .xls, atau .csv
            </p>
          </div>

          {rows.length > 0 && (
            <div className="space-y-2">
              <div className="tabular flex items-center justify-between text-xs">
                <span className="font-medium text-[#5e554a]">
                  Preview ({rows.length} baris)
                </span>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-medium text-[#15803d]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Valid: {validBooks.length}
                  </span>
                  {rows.length - validBooks.length > 0 && (
                    <span className="text-[#a16207]">
                      Dilewati: {rows.length - validBooks.length}
                    </span>
                  )}
                </div>
              </div>

              <div className="max-h-60 overflow-auto rounded-lg border border-[#1f1b16]/10">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[#f1eee7]">
                    <tr className="border-b border-[#1f1b16]/10 font-medium text-[#7b7266]">
                      <th className="px-3 py-2">ISBN</th>
                      <th className="px-3 py-2">Judul</th>
                      <th className="px-3 py-2">Rak</th>
                      <th className="px-3 py-2 text-right">Stok</th>
                      <th className="px-3 py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1f1b16]/8 bg-[#fdfcf9]">
                    {rows.map((r) => (
                      <tr key={`${r.rowNumber}-${r.isbn}`}>
                        <td className="tabular px-3 py-2 font-mono text-[#5e554a]">
                          {r.isbn || "-"}
                        </td>
                        <td className="px-3 py-2 font-medium text-[#1f1b16]">
                          {r.title || "-"}
                        </td>
                        <td className="px-3 py-2 font-mono text-[#5e554a]">
                          {r.shelfCode}
                        </td>
                        <td className="tabular px-3 py-2 text-right font-mono">
                          {r.totalStock}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {r.status === "valid" && (
                            <span className="font-medium text-[#15803d]">
                              Siap import
                            </span>
                          )}
                          {r.status === "existing" && (
                            <span className="text-[#a16207]">ISBN sudah ada</span>
                          )}
                          {r.status === "duplicate_in_file" && (
                            <span className="text-[#a16207]">Duplikat file</span>
                          )}
                          {r.status === "incomplete" && (
                            <span className="text-[#b91c1c]">Tidak lengkap</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#1f1b16]/8 bg-[#f7f5f0] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-4 text-sm font-medium text-[#5e554a] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={saving || validBooks.length === 0}
            className="tabular h-9 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b] disabled:opacity-50"
          >
            {saving ? "Mengimport" : `Import ${validBooks.length} buku`}
          </button>
        </div>
      </div>
    </div>
  );
}
