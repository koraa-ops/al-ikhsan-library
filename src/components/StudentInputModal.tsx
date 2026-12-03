"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Plus,
  Trash2,
  Upload,
  UserPlus,
  X,
} from "lucide-react";
import {
  BulkRowsIcon,
  ExcelImportIcon,
} from "@/components/icons/LibraryIcons";
import type {
  BulkStudentImportResult,
  Student,
  StudentInput,
} from "@/types/library";

export type StudentInputTab = "single" | "bulk" | "excel";

interface BulkRow {
  key: string;
  nis: string;
  name: string;
  className: string;
}

interface ParsedExcelRow {
  rowNumber: number;
  nis: string;
  name: string;
  className: string;
  status: "valid" | "existing" | "duplicate_in_file" | "incomplete";
}

interface StudentInputModalProps {
  initialTab?: StudentInputTab;
  prefillNis?: string;
  editingStudent?: Student | null;
  existingStudents: Student[];
  onClose: () => void;
  onSaveSingle: (input: StudentInput) => Promise<void>;
  onSaveBulk: (inputs: StudentInput[]) => Promise<BulkStudentImportResult>;
  onSuccessMessage: (message: string) => void;
}

function makeEmptyRow(): BulkRow {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    nis: "",
    name: "",
    className: "",
  };
}

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export default function StudentInputModal({
  initialTab = "single",
  prefillNis = "",
  editingStudent = null,
  existingStudents,
  onClose,
  onSaveSingle,
  onSaveBulk,
  onSuccessMessage,
}: StudentInputModalProps) {
  const [activeTab, setActiveTab] = useState<StudentInputTab>(
    editingStudent ? "single" : initialTab
  );

  const [singleForm, setSingleForm] = useState<StudentInput>({
    nis: editingStudent?.nis ?? prefillNis,
    name: editingStudent?.name ?? "",
    className: editingStudent?.className ?? "",
    active: editingStudent?.active ?? true,
  });

  const [bulkRows, setBulkRows] = useState<BulkRow[]>([
    makeEmptyRow(),
    makeEmptyRow(),
    makeEmptyRow(),
  ]);
  const [defaultClass, setDefaultClass] = useState("");

  const [excelFileName, setExcelFileName] = useState<string | null>(null);
  const [excelRows, setExcelRows] = useState<ParsedExcelRow[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const existingNisSet = useMemo(
    () => new Set(existingStudents.map((s) => s.nis.trim().toLowerCase())),
    [existingStudents]
  );

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !singleForm.nis.trim() ||
      !singleForm.name.trim() ||
      !singleForm.className.trim()
    ) {
      setError("NIS, nama lengkap, dan kelas wajib diisi");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSaveSingle({
        nis: singleForm.nis.trim(),
        name: singleForm.name.trim(),
        className: singleForm.className.trim(),
        active: singleForm.active,
      });
      onSuccessMessage(
        editingStudent
          ? `Data siswa "${singleForm.name.trim()}" diperbarui`
          : `Siswa "${singleForm.name.trim()}" (${singleForm.nis.trim()}) ditambahkan`
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan data siswa"
      );
    } finally {
      setSaving(false);
    }
  };

  const updateBulkRow = (
    key: string,
    field: "nis" | "name" | "className",
    value: string
  ) => {
    setBulkRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row))
    );
  };

  const addBulkRows = (count: number) => {
    setBulkRows((prev) => [
      ...prev,
      ...Array.from({ length: count }, () => ({
        ...makeEmptyRow(),
        className: defaultClass.trim(),
      })),
    ]);
  };

  const removeBulkRow = (key: string) => {
    setBulkRows((prev) =>
      prev.length <= 1 ? [makeEmptyRow()] : prev.filter((r) => r.key !== key)
    );
  };

  const applyDefaultClassToAll = () => {
    const clean = defaultClass.trim();
    if (!clean) return;
    setBulkRows((prev) => prev.map((row) => ({ ...row, className: clean })));
  };

  const handleBulkPaste = (
    e: React.ClipboardEvent<HTMLInputElement>,
    startIndex: number
  ) => {
    const text = e.clipboardData.getData("text");
    if (!text.includes("\t") && !text.includes("\n")) return;

    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length <= 1 && !lines[0]?.includes("\t")) return;
    e.preventDefault();

    const parsed: BulkRow[] = lines.map((line) => {
      const cols = line.split("\t").map((c) => c.trim());
      return {
        key: makeEmptyRow().key,
        nis: cols[0] ?? "",
        name: cols[1] ?? "",
        className: cols[2] || defaultClass.trim(),
      };
    });

    setBulkRows((prev) => {
      const next = [...prev];
      return [...next.slice(0, startIndex), ...parsed, ...next.slice(startIndex + 1)];
    });
  };

  const bulkSummary = useMemo(() => {
    const nonEmpty = bulkRows.filter(
      (r) => r.nis.trim() || r.name.trim() || r.className.trim()
    );
    const seen = new Set<string>();
    const valid: StudentInput[] = [];
    let incompleteCount = 0;
    let duplicateCount = 0;

    for (const row of nonEmpty) {
      const nis = row.nis.trim();
      const name = row.name.trim();
      const className = row.className.trim();
      if (!nis || !name || !className) {
        incompleteCount += 1;
        continue;
      }
      const key = nis.toLowerCase();
      if (existingNisSet.has(key) || seen.has(key)) {
        duplicateCount += 1;
        continue;
      }
      seen.add(key);
      valid.push({ nis, name, className, active: true });
    }

    return { nonEmptyCount: nonEmpty.length, valid, incompleteCount, duplicateCount };
  }, [bulkRows, existingNisSet]);

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bulkSummary.valid.length === 0) {
      setError(
        "Belum ada baris valid. Pastikan NIS, nama, dan kelas terisi serta NIS belum terdaftar"
      );
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await onSaveBulk(bulkSummary.valid);
      const skippedText =
        res.skippedNis.length > 0
          ? ` (${res.skippedNis.length} NIS duplikat dilewati)`
          : "";
      onSuccessMessage(`${res.addedCount} data siswa ditambahkan${skippedText}`);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan data siswa"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadTemplate = async () => {
    const XLSX = await import("xlsx");
    const templateData = [
      { NIS: "202400401", Nama: "Fajar Ramadhan", Kelas: "VII A" },
      { NIS: "202400402", Nama: "Gita Savitri", Kelas: "VIII A" },
      { NIS: "202400403", Nama: "Hendra Kusuma", Kelas: "IX B" },
    ];
    const worksheet = XLSX.utils.json_to_sheet(templateData);
    worksheet["!cols"] = [{ wch: 16 }, { wch: 28 }, { wch: 16 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Siswa");
    XLSX.writeFile(workbook, "template-data-siswa.xlsx");
  };

  const parseExcelFile = async (file: File) => {
    setError(null);
    setExcelFileName(file.name);
    try {
      const XLSX = await import("xlsx");
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        setError("File Excel tidak memiliki sheet");
        setExcelRows([]);
        return;
      }

      const sheet = workbook.Sheets[firstSheetName];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: "",
        raw: false,
      });

      const nonEmptyMatrix = matrix.filter(
        (row) =>
          Array.isArray(row) &&
          row.some((cell) => String(cell ?? "").trim() !== "")
      );

      if (nonEmptyMatrix.length === 0) {
        setError("File kosong. Isi kolom NIS, Nama, dan Kelas");
        setExcelRows([]);
        return;
      }

      const firstRowNorm = nonEmptyMatrix[0].map((c) =>
        normalizeHeader(String(c ?? ""))
      );
      const findColIndex = (candidates: string[]) =>
        firstRowNorm.findIndex((h) =>
          candidates.some((cand) => h === cand || h.includes(cand))
        );

      let nisIdx = findColIndex(["nis", "noinduk", "nomorinduk", "nisn"]);
      let nameIdx = findColIndex(["nama", "namalengkap", "namasiswa", "siswa"]);
      let classIdx = findColIndex(["kelas", "rombel", "class"]);

      const hasHeader = nisIdx !== -1 || nameIdx !== -1 || classIdx !== -1;
      if (!hasHeader) {
        nisIdx = 0;
        nameIdx = 1;
        classIdx = 2;
      } else {
        if (nisIdx === -1) nisIdx = 0;
        if (nameIdx === -1) nameIdx = 1;
        if (classIdx === -1) classIdx = 2;
      }

      const dataRows = hasHeader ? nonEmptyMatrix.slice(1) : nonEmptyMatrix;
      const seenInFile = new Set<string>();

      const parsed: ParsedExcelRow[] = dataRows.map((row, idx) => {
        const nis = String(row[nisIdx] ?? "").trim();
        const name = String(row[nameIdx] ?? "").trim();
        const className = String(row[classIdx] ?? "").trim();
        const key = nis.toLowerCase();

        let status: ParsedExcelRow["status"] = "valid";
        if (!nis || !name || !className) {
          status = "incomplete";
        } else if (existingNisSet.has(key)) {
          status = "existing";
        } else if (seenInFile.has(key)) {
          status = "duplicate_in_file";
        } else {
          seenInFile.add(key);
        }

        return {
          rowNumber: (hasHeader ? 2 : 1) + idx,
          nis,
          name,
          className,
          status,
        };
      });

      setExcelRows(parsed);
    } catch {
      setError("Gagal membaca file. Pastikan format .xlsx, .xls, atau .csv");
      setExcelRows([]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void parseExcelFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void parseExcelFile(file);
  };

  const validExcelStudents = useMemo<StudentInput[]>(
    () =>
      excelRows
        .filter((r) => r.status === "valid")
        .map((r) => ({
          nis: r.nis,
          name: r.name,
          className: r.className,
          active: true,
        })),
    [excelRows]
  );

  const handleExcelImport = async () => {
    if (validExcelStudents.length === 0) {
      setError("Tidak ada baris valid untuk diimport");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await onSaveBulk(validExcelStudents);
      const totalSkipped = excelRows.length - res.addedCount;
      onSuccessMessage(
        totalSkipped > 0
          ? `Import Excel selesai: ${res.addedCount} ditambahkan, ${totalSkipped} dilewati`
          : `Import Excel selesai: ${res.addedCount} siswa ditambahkan`
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengimport data Excel"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1b16]/45 p-4">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#1f1b16]/12 bg-[#fdfcf9] shadow-[0_8px_24px_rgba(31,27,22,0.16)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1f1b16]/8 px-6 py-4">
          <div>
            <h3 className="text-base font-medium text-[#1f1b16]">
              {editingStudent ? "Edit data siswa" : "Input data siswa"}
            </h3>
            <p className="mt-0.5 text-xs text-[#7b7266]">
              {editingStudent
                ? "Perbarui NIS, nama lengkap, atau kelas siswa"
                : "Pilih input satuan, tabel banyak baris, atau import Excel"}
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

        {/* Mode Switcher */}
        {!editingStudent && (
          <div className="border-b border-[#1f1b16]/8 bg-[#f7f5f0] px-6 py-3">
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#ebe7de] p-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("single");
                  setError(null);
                }}
                className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                  activeTab === "single"
                    ? "bg-[#fdfcf9] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                    : "text-[#5e554a] hover:text-[#1f1b16]"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Satu-satu
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("bulk");
                  setError(null);
                }}
                className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                  activeTab === "bulk"
                    ? "bg-[#fdfcf9] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                    : "text-[#5e554a] hover:text-[#1f1b16]"
                }`}
              >
                <BulkRowsIcon className="h-3.5 w-3.5" />
                Input banyak
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("excel");
                  setError(null);
                }}
                className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                  activeTab === "excel"
                    ? "bg-[#fdfcf9] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                    : "text-[#5e554a] hover:text-[#1f1b16]"
                }`}
              >
                <ExcelImportIcon className="h-3.5 w-3.5" />
                Import Excel
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-[#b91c1c]/20 bg-[#b91c1c]/6 px-3 py-2 text-xs text-[#b91c1c]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* TAB 1: SINGLE */}
          {activeTab === "single" && (
            <form
              id="single-student-form"
              onSubmit={handleSingleSubmit}
              className="space-y-4"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  NIS (Nomor Induk Siswa) *
                </label>
                <input
                  type="text"
                  required
                  value={singleForm.nis}
                  onChange={(e) =>
                    setSingleForm({ ...singleForm, nis: e.target.value })
                  }
                  placeholder="202400105"
                  className="tabular h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 font-mono text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  Nama lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={singleForm.name}
                  onChange={(e) =>
                    setSingleForm({ ...singleForm, name: e.target.value })
                  }
                  placeholder="Nama lengkap siswa"
                  className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  Kelas *
                </label>
                <input
                  type="text"
                  required
                  value={singleForm.className}
                  onChange={(e) =>
                    setSingleForm({ ...singleForm, className: e.target.value })
                  }
                  placeholder="VIII A"
                  className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                />
              </div>
            </form>
          )}

          {/* TAB 2: BULK */}
          {activeTab === "bulk" && (
            <form
              id="bulk-student-form"
              onSubmit={handleBulkSubmit}
              className="space-y-4"
            >
              <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#1f1b16]/10 bg-[#f7f5f0] p-3 sm:flex-row sm:items-center">
                <p className="text-xs text-[#5e554a]">
                  Ketik beberapa baris sekaligus atau tempel langsung dari Excel
                  (kolom NIS, Nama, Kelas) ke kotak NIS
                </p>
                <div className="flex shrink-0 items-center gap-1.5">
                  <input
                    type="text"
                    value={defaultClass}
                    onChange={(e) => setDefaultClass(e.target.value)}
                    placeholder="Kelas massal"
                    className="h-8 w-32 rounded-md border border-[#1f1b16]/14 bg-[#fdfcf9] px-2.5 text-xs text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={applyDefaultClassToAll}
                    disabled={!defaultClass.trim()}
                    className="h-8 rounded-md border border-[#1f1b16]/12 bg-[#fdfcf9] px-2.5 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de] disabled:opacity-45"
                  >
                    Terapkan
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[#1f1b16]/10">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#1f1b16]/10 bg-[#f1eee7]/70 font-medium text-[#7b7266]">
                      <th className="w-10 px-3 py-2 text-center">#</th>
                      <th className="px-2 py-2">NIS *</th>
                      <th className="px-2 py-2">Nama lengkap *</th>
                      <th className="px-2 py-2">Kelas *</th>
                      <th className="w-10 px-2 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1f1b16]/8 bg-[#fdfcf9]">
                    {bulkRows.map((row, idx) => {
                      const cleanNis = row.nis.trim().toLowerCase();
                      const isExisting =
                        cleanNis !== "" && existingNisSet.has(cleanNis);

                      return (
                        <tr key={row.key}>
                          <td className="tabular px-3 py-2 text-center font-mono text-[#7b7266]">
                            {idx + 1}
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={row.nis}
                              onPaste={(e) => handleBulkPaste(e, idx)}
                              onChange={(e) =>
                                updateBulkRow(row.key, "nis", e.target.value)
                              }
                              placeholder="202400105"
                              className={`tabular h-8 w-full rounded-md border px-2 font-mono text-xs focus:outline-none ${
                                isExisting
                                  ? "border-[#a16207]/50 bg-[#a16207]/6 text-[#a16207]"
                                  : "border-[#1f1b16]/12 bg-[#fdfcf9] text-[#1f1b16] focus:border-[#0f5c4d]"
                              }`}
                            />
                            {isExisting && (
                              <p className="mt-0.5 text-xs text-[#a16207]">
                                NIS sudah terdaftar
                              </p>
                            )}
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={row.name}
                              onChange={(e) =>
                                updateBulkRow(row.key, "name", e.target.value)
                              }
                              placeholder="Nama siswa"
                              className="h-8 w-full rounded-md border border-[#1f1b16]/12 bg-[#fdfcf9] px-2 text-xs text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={row.className}
                              onChange={(e) =>
                                updateBulkRow(
                                  row.key,
                                  "className",
                                  e.target.value
                                )
                              }
                              placeholder="VIII A"
                              className="h-8 w-full rounded-md border border-[#1f1b16]/12 bg-[#fdfcf9] px-2 text-xs text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                            />
                          </td>
                          <td className="px-2 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeBulkRow(row.key)}
                              title="Hapus baris"
                              className="flex h-7 w-7 items-center justify-center rounded-md text-[#7b7266] transition-colors duration-150 hover:bg-[#b91c1c]/8 hover:text-[#b91c1c]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addBulkRows(1)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah baris
                  </button>
                  <button
                    type="button"
                    onClick={() => addBulkRows(5)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
                  >
                    <Plus className="h-3.5 w-3.5" />5 baris
                  </button>
                </div>

                <div className="tabular flex items-center gap-3 text-xs">
                  <span className="font-medium text-[#15803d]">
                    Siap simpan: {bulkSummary.valid.length}
                  </span>
                  {bulkSummary.duplicateCount > 0 && (
                    <span className="text-[#a16207]">
                      Duplikat: {bulkSummary.duplicateCount}
                    </span>
                  )}
                  {bulkSummary.incompleteCount > 0 && (
                    <span className="text-[#b91c1c]">
                      Belum lengkap: {bulkSummary.incompleteCount}
                    </span>
                  )}
                </div>
              </div>
            </form>
          )}

          {/* TAB 3: EXCEL */}
          {activeTab === "excel" && (
            <div className="space-y-4">
              <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#1f1b16]/10 bg-[#f7f5f0] p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-medium text-[#1f1b16]">
                    Format kolom Excel: NIS, Nama, Kelas
                  </p>
                  <p className="mt-0.5 text-xs text-[#7b7266]">
                    Mendukung .xlsx, .xls, dan .csv
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
                >
                  <Download className="h-3.5 w-3.5 text-[#0f5c4d]" />
                  Unduh template (.xlsx)
                </button>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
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
                  onChange={handleFileChange}
                  className="hidden"
                />
                <Upload className="h-6 w-6 text-[#0f5c4d]" />
                <p className="mt-3 text-sm font-medium text-[#1f1b16]">
                  {excelFileName
                    ? `File dipilih: ${excelFileName}`
                    : "Pilih file Excel atau seret ke sini"}
                </p>
                <p className="mt-1 text-xs text-[#7b7266]">
                  Kolom: NIS, Nama, Kelas
                </p>
              </div>

              {excelRows.length > 0 && (
                <div className="space-y-2">
                  <div className="tabular flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#5e554a]">
                      Preview data ({excelRows.length} baris)
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 font-medium text-[#15803d]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Valid: {validExcelStudents.length}
                      </span>
                      {excelRows.length - validExcelStudents.length > 0 && (
                        <span className="text-[#a16207]">
                          Dilewati:{" "}
                          {excelRows.length - validExcelStudents.length}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="max-h-60 overflow-auto rounded-lg border border-[#1f1b16]/10">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-[#f1eee7]">
                        <tr className="border-b border-[#1f1b16]/10 font-medium text-[#7b7266]">
                          <th className="px-3 py-2">Baris</th>
                          <th className="px-3 py-2">NIS</th>
                          <th className="px-3 py-2">Nama</th>
                          <th className="px-3 py-2">Kelas</th>
                          <th className="px-3 py-2 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1f1b16]/8 bg-[#fdfcf9]">
                        {excelRows.map((r) => (
                          <tr key={`${r.rowNumber}-${r.nis}`}>
                            <td className="tabular px-3 py-2 font-mono text-[#7b7266]">
                              {r.rowNumber}
                            </td>
                            <td className="tabular px-3 py-2 font-mono font-medium text-[#1f1b16]">
                              {r.nis || "-"}
                            </td>
                            <td className="px-3 py-2 text-[#1f1b16]">
                              {r.name || "-"}
                            </td>
                            <td className="px-3 py-2 text-[#5e554a]">
                              {r.className || "-"}
                            </td>
                            <td className="px-3 py-2 text-right">
                              {r.status === "valid" && (
                                <span className="font-medium text-[#15803d]">
                                  Siap import
                                </span>
                              )}
                              {r.status === "existing" && (
                                <span className="text-[#a16207]">
                                  NIS sudah ada
                                </span>
                              )}
                              {r.status === "duplicate_in_file" && (
                                <span className="text-[#a16207]">
                                  Duplikat file
                                </span>
                              )}
                              {r.status === "incomplete" && (
                                <span className="text-[#b91c1c]">
                                  Tidak lengkap
                                </span>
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
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[#1f1b16]/8 bg-[#f7f5f0] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-4 text-sm font-medium text-[#5e554a] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
          >
            Batal
          </button>

          {activeTab === "single" && (
            <button
              type="submit"
              form="single-student-form"
              disabled={saving}
              className="h-9 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b] disabled:opacity-50"
            >
              {saving
                ? "Menyimpan"
                : editingStudent
                  ? "Simpan perubahan"
                  : "Simpan siswa"}
            </button>
          )}

          {activeTab === "bulk" && (
            <button
              type="submit"
              form="bulk-student-form"
              disabled={saving || bulkSummary.valid.length === 0}
              className="tabular h-9 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b] disabled:opacity-50"
            >
              {saving
                ? "Menyimpan"
                : `Simpan ${bulkSummary.valid.length} siswa`}
            </button>
          )}

          {activeTab === "excel" && (
            <button
              type="button"
              onClick={handleExcelImport}
              disabled={saving || validExcelStudents.length === 0}
              className="tabular h-9 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b] disabled:opacity-50"
            >
              {saving
                ? "Mengimport"
                : `Import ${validExcelStudents.length} siswa`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
