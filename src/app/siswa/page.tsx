"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  GraduationCap,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import ClassPromotionModal from "@/components/ClassPromotionModal";
import {
  BulkRowsIcon,
  ExcelImportIcon,
  StudentCardIcon,
} from "@/components/icons/LibraryIcons";
import NisBarcodeCard from "@/components/NisBarcodeCard";
import { TableRowsSkeleton } from "@/components/LoadingStates";
import StudentInputModal, {
  type StudentInputTab,
} from "@/components/StudentInputModal";
import { useLibrary } from "@/lib/LibraryContext";
import type { Student } from "@/types/library";

export default function SiswaPage() {
  const {
    students,
    loans,
    loading,
    addStudent,
    addStudentsBulk,
    updateStudent,
    deleteStudent,
    promoteStudentsByClass,
  } = useLibrary();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"aktif" | "semua" | "nonaktif">("aktif");
  const [modalOpen, setModalOpen] = useState(false);
  const [promotionOpen, setPromotionOpen] = useState(false);
  const [modalInitialTab, setModalInitialTab] =
    useState<StudentInputTab>("single");
  const [prefillNis, setPrefillNis] = useState("");
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [cardStudent, setCardStudent] = useState<Student | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const nisParam = new URLSearchParams(window.location.search).get("nis");
    if (nisParam) {
      setEditingStudent(null);
      setPrefillNis(nisParam);
      setModalInitialTab("single");
      setModalOpen(true);
    }
  }, []);

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (statusFilter === "aktif" && !s.active) return false;
      if (statusFilter === "nonaktif" && s.active) return false;
      if (!q) return true;
      return (
        s.nis.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
      );
    });
  }, [students, query, statusFilter]);

  const openInputModal = (tab: StudentInputTab) => {
    setEditingStudent(null);
    setPrefillNis("");
    setModalInitialTab(tab);
    setModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setPrefillNis("");
    setModalInitialTab("single");
    setModalOpen(true);
  };

  const handleDelete = async (student: Student) => {
    if (
      !window.confirm(
        `Hapus data siswa "${student.name}" (NIS: ${student.nis})?`
      )
    ) {
      return;
    }
    await deleteStudent(student.id);
    setToast(`Siswa "${student.name}" dihapus`);
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#1f1b16]/8 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#1f1b16]">
            Data siswa
          </h1>
          <p className="mt-1 text-sm text-[#5e554a]">
            Input satuan, banyak sekaligus, atau import Excel untuk NIS, nama,
            dan kelas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPromotionOpen(true)}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3.5 text-sm font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
          >
            <GraduationCap className="h-4 w-4 text-[#5e554a]" />
            Kenaikan kelas
          </button>
          <button
            type="button"
            onClick={() => openInputModal("excel")}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3.5 text-sm font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
          >
            <ExcelImportIcon className="h-4 w-4 text-[#0f5c4d]" />
            Import Excel
          </button>
          <button
            type="button"
            onClick={() => openInputModal("bulk")}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3.5 text-sm font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
          >
            <BulkRowsIcon className="h-4 w-4 text-[#5e554a]" />
            Input banyak
          </button>
          <button
            type="button"
            onClick={() => openInputModal("single")}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b]"
          >
            <Plus className="h-4 w-4" />
            Tambah siswa
          </button>
        </div>
      </div>

      {/* Success Toast */}
      {toast && (
        <div className="flex items-center justify-between rounded-xl border border-[#15803d]/20 bg-[#15803d]/6 px-4 py-3 text-sm text-[#15803d]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="rounded-lg p-1 opacity-70 transition-opacity hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7b7266]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari NIS, nama, atau kelas"
            className="h-10 w-full rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] pl-10 pr-4 text-sm text-[#1f1b16] placeholder:text-[#7b7266] focus:border-[#0f5c4d] focus:outline-none"
          />
        </div>
        <div className="inline-flex rounded-lg bg-[#f1eee7] p-1 text-xs">
          {(
            [
              ["aktif", "Aktif"],
              ["semua", "Semua"],
              ["nonaktif", "Lulus / nonaktif"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`h-8 rounded-md px-3 font-medium transition-colors duration-150 ${
                statusFilter === key
                  ? "bg-[#fdfcf9] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                  : "text-[#5e554a] hover:text-[#1f1b16]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#1f1b16]/8 bg-[#f1eee7]/70 text-xs font-medium text-[#7b7266]">
                <th className="px-5 py-3">NIS</th>
                <th className="px-4 py-3">Nama siswa</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Pinjaman aktif</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f1b16]/8">
              {loading ? (
                <TableRowsSkeleton rows={5} cols={5} />
              ) : (
                filteredStudents.map((student) => {
                const activeCount = loans.filter(
                  (l) => l.studentId === student.id && l.status === "dipinjam"
                ).length;

                return (
                  <tr
                    key={student.id}
                    className="transition-colors duration-150 hover:bg-[#f7f5f0]"
                  >
                    <td className="px-5 py-3.5">
                      <span className="catalog-tag">{student.nis}</span>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#1f1b16]">
                      <span>{student.name}</span>
                      {!student.active && (
                        <span className="ml-2 text-xs font-normal text-[#7b7266]">
                          (Lulus / nonaktif)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5e554a]">
                      {student.className}
                    </td>
                    <td className="tabular px-4 py-3.5 text-xs">
                      {activeCount > 0 ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#0f5c4d]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#0f5c4d]" />
                          {activeCount} buku
                        </span>
                      ) : (
                        <span className="text-[#7b7266]">0</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setCardStudent(student)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-2.5 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
                        >
                          <StudentCardIcon className="h-3.5 w-3.5 text-[#0f5c4d]" />
                          Kartu barcode
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(student)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5e554a] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
                          title="Edit siswa"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(student)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7b7266] transition-colors duration-150 hover:bg-[#b91c1c]/8 hover:text-[#b91c1c]"
                          title="Hapus siswa"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
              )}

              {!loading && filteredStudents.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-sm text-[#7b7266]"
                  >
                    Belum ada data siswa yang cocok
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Flexible Student Input Modal */}
      {modalOpen && (
        <StudentInputModal
          initialTab={modalInitialTab}
          prefillNis={prefillNis}
          editingStudent={editingStudent}
          existingStudents={students}
          onClose={() => setModalOpen(false)}
          onSaveSingle={async (input) => {
            if (editingStudent) {
              await updateStudent(editingStudent.id, input);
            } else {
              await addStudent(input);
            }
          }}
          onSaveBulk={addStudentsBulk}
          onSuccessMessage={(msg) => setToast(msg)}
        />
      )}

      {/* Barcode Card Modal */}
      {cardStudent && (
        <NisBarcodeCard
          student={cardStudent}
          onClose={() => setCardStudent(null)}
        />
      )}

      {/* Class Promotion & Graduation Modal */}
      {promotionOpen && (
        <ClassPromotionModal
          students={students}
          onClose={() => setPromotionOpen(false)}
          onExecute={promoteStudentsByClass}
          onSuccessMessage={(msg) => setToast(msg)}
        />
      )}
    </div>
  );
}
