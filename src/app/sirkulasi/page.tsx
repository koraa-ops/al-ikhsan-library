"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Download,
  RotateCcw,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import BarcodeScanner from "@/components/BarcodeScanner";
import BookCover from "@/components/BookCover";
import { BarcodeNisIcon } from "@/components/icons/LibraryIcons";
import { useLibrary } from "@/lib/LibraryContext";
import {
  calculateFine,
  calculateOverdueDays,
  formatCurrency,
  formatDate,
  type Book,
  type Loan,
  type Student,
} from "@/types/library";

export default function SirkulasiPage() {
  const {
    books,
    students,
    loans,
    settings,
    borrowBook,
    returnBook,
    extendLoan,
    markFinePaid,
  } = useLibrary();

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [notFoundNis, setNotFoundNis] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"pinjam" | "kembali">("pinjam");

  const [bookSearch, setBookSearch] = useState("");
  const [showBookScanner, setShowBookScanner] = useState(false);
  const [showReturnScanner, setShowReturnScanner] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState<string>("");
  const [durationDays, setDurationDays] = useState<number>(
    settings.defaultLoanDays
  );
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setDurationDays(settings.defaultLoanDays);
  }, [settings.defaultLoanDays]);

  const normalizeIsbn = (val: string) =>
    val.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [historyFilter, setHistoryFilter] = useState<
    "semua" | "dipinjam" | "terlambat" | "dikembalikan"
  >("semua");
  const [historyQuery, setHistoryQuery] = useState("");

  const handleScanNis = (rawNis: string) => {
    const clean = rawNis.trim().toLowerCase();
    const found = students.find((s) => s.nis.trim().toLowerCase() === clean);
    if (found) {
      setSelectedStudent(found);
      setNotFoundNis(null);
      setFeedback(null);
    } else {
      setSelectedStudent(null);
      setNotFoundNis(rawNis.trim());
    }
  };

  const studentActiveLoans = useMemo(() => {
    if (!selectedStudent) return [];
    return loans.filter(
      (l) => l.studentId === selectedStudent.id && l.status === "dipinjam"
    );
  }, [loans, selectedStudent]);

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return books.filter((b) => {
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.shelfCode.toLowerCase().includes(q)
      );
    });
  }, [books, bookSearch]);

  const selectedBook: Book | undefined = books.find(
    (b) => b.id === selectedBookId
  );

  const handleScanBookIsbnForBorrow = (rawIsbn: string) => {
    const clean = normalizeIsbn(rawIsbn);
    if (!clean) return;
    const matched = books.find((b) => normalizeIsbn(b.isbn) === clean);
    if (!matched) {
      setFeedback({
        type: "error",
        message: `Buku dengan ISBN "${rawIsbn.trim()}" tidak ditemukan di katalog`,
      });
      return;
    }
    if (matched.availableStock <= 0) {
      setFeedback({
        type: "error",
        message: `Stok buku "${matched.title}" sedang habis`,
      });
      return;
    }
    setSelectedBookId(matched.id);
    setBookSearch(matched.isbn);
    setShowBookScanner(false);
    setFeedback({
      type: "success",
      message: `Buku "${matched.title}" dipilih — klik Konfirmasi peminjaman`,
    });
  };

  const handleScanBookIsbnForReturn = async (rawIsbn: string) => {
    const clean = normalizeIsbn(rawIsbn);
    if (!clean) return;
    const matchedLoan = studentActiveLoans.find(
      (l) => normalizeIsbn(l.bookIsbn) === clean
    );
    if (!matchedLoan) {
      setFeedback({
        type: "error",
        message: `ISBN "${rawIsbn.trim()}" tidak tercatat dalam pinjaman aktif siswa ini`,
      });
      return;
    }
    setShowReturnScanner(false);
    await handleReturn(matchedLoan);
  };

  const handleExportHistoryExcel = async () => {
    const XLSX = await import("xlsx");
    const exportRows = filteredHistory.map((loan) => {
      const overdueDays =
        loan.status === "dipinjam"
          ? calculateOverdueDays(loan.dueDate)
          : calculateOverdueDays(loan.dueDate, loan.returnDate);
      const fine =
        loan.status === "dikembalikan"
          ? loan.fineAmount
          : calculateFine(loan.dueDate, null, settings.finePerDay);
      return {
        "Tanggal Pinjam": formatDate(loan.borrowDate),
        "Jatuh Tempo": formatDate(loan.dueDate),
        "Tanggal Kembali": formatDate(loan.returnDate),
        NIS: loan.studentNis,
        "Nama Siswa": loan.studentName,
        Kelas: loan.studentClass,
        ISBN: loan.bookIsbn,
        "Judul Buku": loan.bookTitle,
        Status:
          loan.status === "dikembalikan"
            ? "Dikembalikan"
            : overdueDays > 0
              ? "Terlambat"
              : "Dipinjam",
        "Keterlambatan (Hari)": overdueDays,
        "Denda (Rp)": fine,
        "Status Denda":
          fine <= 0 ? "-" : loan.finePaid ? "Lunas" : "Belum lunas",
        Catatan: loan.notes || "",
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportRows);
    ws["!cols"] = [
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 14 },
      { wch: 24 },
      { wch: 12 },
      { wch: 20 },
      { wch: 28 },
      { wch: 14 },
      { wch: 18 },
      { wch: 14 },
      { wch: 24 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Laporan Sirkulasi");
    const stamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `laporan-sirkulasi-${stamp}.xlsx`);
  };

  const isLimitReached =
    studentActiveLoans.length >= settings.maxBooksPerStudent;

  const handleBorrowSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !selectedBook) return;
    if (!selectedStudent.active) {
      setFeedback({
        type: "error",
        message: "Siswa ini berstatus nonaktif/lulus dan tidak dapat meminjam buku baru",
      });
      return;
    }
    if (isLimitReached) {
      setFeedback({
        type: "error",
        message: `Batas maksimal ${settings.maxBooksPerStudent} buku aktif untuk siswa ini sudah tercapai`,
      });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await borrowBook({
        student: selectedStudent,
        book: selectedBook,
        durationDays,
        notes,
      });
      setFeedback({
        type: "success",
        message: `Peminjaman "${selectedBook.title}" dicatat untuk ${selectedStudent.name} (${selectedStudent.nis})`,
      });
      setSelectedBookId("");
      setBookSearch("");
      setNotes("");
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal mencatat peminjaman",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleExtend = async (loan: Loan) => {
    setSubmitting(true);
    setFeedback(null);
    try {
      await extendLoan(loan, settings.defaultLoanDays);
      setFeedback({
        type: "success",
        message: `Jatuh tempo "${loan.bookTitle}" diperpanjang ${settings.defaultLoanDays} hari`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal memperpanjang pinjaman",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkFinePaid = async (loan: Loan) => {
    setSubmitting(true);
    setFeedback(null);
    try {
      await markFinePaid(loan.id);
      setFeedback({
        type: "success",
        message: `Denda ${formatCurrency(loan.fineAmount)} untuk "${loan.bookTitle}" ditandai lunas`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal memperbarui status denda",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturn = async (loan: Loan) => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const { fineAmount } = await returnBook(loan);
      setFeedback({
        type: "success",
        message:
          fineAmount > 0
            ? `"${loan.bookTitle}" dikembalikan dengan denda ${formatCurrency(fineAmount)}`
            : `"${loan.bookTitle}" berhasil dikembalikan tepat waktu`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal memproses pengembalian",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    return loans.filter((loan) => {
      if (historyFilter === "dipinjam" && loan.status !== "dipinjam") {
        return false;
      }
      if (historyFilter === "dikembalikan" && loan.status !== "dikembalikan") {
        return false;
      }
      if (
        historyFilter === "terlambat" &&
        (loan.status !== "dipinjam" || calculateOverdueDays(loan.dueDate) <= 0)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        loan.studentNis.toLowerCase().includes(q) ||
        loan.studentName.toLowerCase().includes(q) ||
        loan.bookTitle.toLowerCase().includes(q) ||
        loan.bookIsbn.toLowerCase().includes(q)
      );
    });
  }, [loans, historyFilter, historyQuery]);

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div className="border-b border-[#1f1b16]/8 pb-6">
        <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#1f1b16]">
          Sirkulasi & scan NIS
        </h1>
        <p className="mt-1 text-sm text-[#5e554a]">
          Pindai kartu pelajar untuk mencatat peminjaman dan pengembalian buku
        </p>
      </div>

      {/* NIS Barcode Scanner */}
      <BarcodeScanner
        onScan={handleScanNis}
        quickSamples={students.slice(0, 4).map((s) => ({
          code: s.nis,
          label: s.name.split(" ")[0],
        }))}
      />

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-[#15803d]/20 bg-[#15803d]/6 text-[#15803d]"
              : "border-[#b91c1c]/20 bg-[#b91c1c]/6 text-[#b91c1c]"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded-lg p-1 opacity-70 transition-opacity hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Not Found NIS Alert */}
      {notFoundNis && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#a16207]/25 bg-[#a16207]/6 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#a16207]" />
            <div>
              <p className="text-sm font-medium text-[#1f1b16]">
                NIS <span className="catalog-tag mx-1">{notFoundNis}</span>{" "}
                belum terdaftar
              </p>
              <p className="mt-0.5 text-xs text-[#5e554a]">
                Pastikan barcode benar atau daftarkan siswa baru terlebih dahulu
              </p>
            </div>
          </div>
          <Link
            href={`/siswa?nis=${encodeURIComponent(notFoundNis)}`}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0f5c4d] px-4 text-xs font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Daftarkan siswa
          </Link>
        </div>
      )}

      {/* Identified Student Workspace */}
      {selectedStudent && (
        <div className="surface-card rounded-xl border-[#0f5c4d]/30 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1f1b16]/8 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-medium text-[#1f1b16]">
                  {selectedStudent.name}
                </h2>
                <span className="catalog-tag">{selectedStudent.nis}</span>
                <span className="text-xs text-[#5e554a]">
                  {selectedStudent.className}
                </span>
              </div>
              <p className="tabular mt-1 text-xs text-[#7b7266]">
                Sedang meminjam {studentActiveLoans.length} /{" "}
                {settings.maxBooksPerStudent} buku
                {!selectedStudent.active && " · Status nonaktif / lulus"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg bg-[#f1eee7] p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("pinjam")}
                  className={`h-7 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                    activeTab === "pinjam"
                      ? "bg-[#fdfcf9] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                      : "text-[#5e554a] hover:text-[#1f1b16]"
                  }`}
                >
                  Pinjam buku
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("kembali")}
                  className={`tabular h-7 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                    activeTab === "kembali"
                      ? "bg-[#fdfcf9] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                      : "text-[#5e554a] hover:text-[#1f1b16]"
                  }`}
                >
                  Pengembalian ({studentActiveLoans.length})
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                title="Tutup sesi siswa"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7b7266] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {activeTab === "pinjam" ? (
            <form onSubmit={handleBorrowSubmit} className="mt-5 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[#5e554a]">
                    Pilih atau scan barcode ISBN buku
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowBookScanner((prev) => !prev)}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#1f1b16]/12 bg-[#f7f5f0] px-2.5 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
                  >
                    <BarcodeNisIcon className="h-3.5 w-3.5 text-[#0f5c4d]" />
                    {showBookScanner ? "Tutup scanner ISBN" : "Scan barcode ISBN"}
                  </button>
                </div>

                {showBookScanner && (
                  <div className="mb-3">
                    <BarcodeScanner
                      onScan={handleScanBookIsbnForBorrow}
                      readerId="isbn-borrow-reader"
                      label="Pemindai barcode ISBN buku"
                      placeholder="Scan barcode ISBN di belakang sampul buku"
                      buttonLabel="Pilih buku"
                    />
                  </div>
                )}

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7b7266]" />
                  <input
                    type="text"
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const clean = normalizeIsbn(bookSearch);
                        const exact = books.find(
                          (b) => normalizeIsbn(b.isbn) === clean
                        );
                        if (exact) {
                          e.preventDefault();
                          handleScanBookIsbnForBorrow(bookSearch);
                        }
                      }
                    }}
                    placeholder="Cari judul, penulis, atau tembak barcode ISBN + Enter"
                    className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#f7f5f0] pl-10 pr-4 text-sm text-[#1f1b16] placeholder:text-[#7b7266] focus:border-[#0f5c4d] focus:bg-[#fdfcf9] focus:outline-none"
                  />
                </div>

                <div className="mt-3 grid max-h-56 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredBooks.map((book) => {
                    const isSelected = selectedBookId === book.id;
                    const outOfStock = book.availableStock <= 0;
                    return (
                      <button
                        key={book.id}
                        type="button"
                        disabled={outOfStock}
                        onClick={() => setSelectedBookId(book.id)}
                        className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors duration-150 ${
                          isSelected
                            ? "border-[#0f5c4d] bg-[#0f5c4d]/5"
                            : outOfStock
                              ? "cursor-not-allowed border-[#1f1b16]/8 bg-[#f1eee7]/60 opacity-55"
                              : "border-[#1f1b16]/10 bg-[#fdfcf9] hover:bg-[#f7f5f0]"
                        }`}
                      >
                        <BookCover
                          title={book.title}
                          coverImage={book.coverImage}
                          coverColor={book.coverColor}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#1f1b16]">
                            {book.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-[#7b7266]">
                            <span className="truncate font-mono">
                              {book.isbn}
                            </span>
                            <span className="catalog-tag">
                              {book.shelfCode}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`tabular shrink-0 font-mono text-xs font-medium ${
                            outOfStock ? "text-[#b91c1c]" : "text-[#15803d]"
                          }`}
                        >
                          {outOfStock ? "Habis" : `${book.availableStock} eks`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5e554a]">
                    Durasi pinjam
                  </label>
                  <select
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                  >
                    <option value={3}>3 hari</option>
                    <option value={7}>7 hari (standar)</option>
                    <option value={14}>14 hari</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-[#5e554a]">
                    Catatan (opsional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Kondisi buku atau keperluan tugas"
                    className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] placeholder:text-[#7b7266] focus:border-[#0f5c4d] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={
                    !selectedBook ||
                    submitting ||
                    isLimitReached ||
                    !selectedStudent.active
                  }
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {submitting
                    ? "Menyimpan"
                    : !selectedStudent.active
                      ? "Siswa nonaktif"
                      : isLimitReached
                        ? `Batas ${settings.maxBooksPerStudent} buku tercapai`
                        : "Konfirmasi peminjaman"}
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-5 space-y-4">
              {studentActiveLoans.length > 0 && (
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#5e554a]">
                    Scan barcode ISBN buku untuk pengembalian otomatis
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowReturnScanner((prev) => !prev)}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#1f1b16]/12 bg-[#f7f5f0] px-2.5 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
                  >
                    <BarcodeNisIcon className="h-3.5 w-3.5 text-[#0f5c4d]" />
                    {showReturnScanner ? "Tutup scanner ISBN" : "Scan ISBN kembali"}
                  </button>
                </div>
              )}

              {showReturnScanner && studentActiveLoans.length > 0 && (
                <BarcodeScanner
                  onScan={(code) => void handleScanBookIsbnForReturn(code)}
                  readerId="isbn-return-reader"
                  label="Scan ISBN untuk pengembalian cepat"
                  placeholder="Scan barcode ISBN buku yang dikembalikan"
                  buttonLabel="Proses kembali"
                />
              )}

              {studentActiveLoans.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#1f1b16]/14 py-8 text-center text-sm text-[#7b7266]">
                  Tidak ada buku yang perlu dikembalikan oleh siswa ini
                </div>
              ) : (
                <div className="divide-y divide-[#1f1b16]/8 rounded-lg border border-[#1f1b16]/10">
                  {studentActiveLoans.map((loan) => {
                    const overdueDays = calculateOverdueDays(loan.dueDate);
                    const fine = calculateFine(
                      loan.dueDate,
                      null,
                      settings.finePerDay
                    );
                    return (
                      <div
                        key={loan.id}
                        className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#1f1b16]">
                            {loan.bookTitle}
                          </p>
                          <p className="tabular mt-0.5 text-xs text-[#7b7266]">
                            Dipinjam {formatDate(loan.borrowDate)} · Jatuh tempo{" "}
                            {formatDate(loan.dueDate)}
                            {(loan.renewCount ?? 0) > 0 &&
                              ` · Diperpanjang ${loan.renewCount}x`}
                          </p>
                          {overdueDays > 0 && (
                            <p className="tabular mt-1 text-xs font-medium text-[#b91c1c]">
                              Terlambat {overdueDays} hari · Denda{" "}
                              {formatCurrency(fine)}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleExtend(loan)}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de] disabled:opacity-50"
                          >
                            <CalendarPlus className="h-3.5 w-3.5 text-[#5e554a]" />
                            Perpanjang +{settings.defaultLoanDays} hr
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleReturn(loan)}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#0f5c4d] px-3 text-xs font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b] disabled:opacity-50"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Kembalikan
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Circulation History Table */}
      <section className="surface-card rounded-xl p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#1f1b16]/8 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-medium text-[#1f1b16]">
              Riwayat sirkulasi
            </h2>
            <p className="tabular mt-0.5 text-xs text-[#7b7266]">
              {filteredHistory.length} transaksi tercatat
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7b7266]" />
              <input
                type="text"
                value={historyQuery}
                onChange={(e) => setHistoryQuery(e.target.value)}
                placeholder="Cari NIS, siswa, buku"
                className="h-8 w-52 rounded-lg border border-[#1f1b16]/12 bg-[#f7f5f0] pl-8 pr-3 text-xs text-[#1f1b16] placeholder:text-[#7b7266] focus:border-[#0f5c4d] focus:bg-[#fdfcf9] focus:outline-none"
              />
            </div>

            <div className="inline-flex rounded-lg bg-[#f1eee7] p-1 text-xs">
              {(
                [
                  ["semua", "Semua"],
                  ["dipinjam", "Dipinjam"],
                  ["terlambat", "Terlambat"],
                  ["dikembalikan", "Kembali"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setHistoryFilter(key)}
                  className={`h-6 rounded-md px-2.5 font-medium transition-colors duration-150 ${
                    historyFilter === key
                      ? "bg-[#fdfcf9] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                      : "text-[#5e554a] hover:text-[#1f1b16]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportHistoryExcel}
              disabled={filteredHistory.length === 0}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-[#0f5c4d]" />
              Export Excel
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#1f1b16]/8 text-xs font-medium text-[#7b7266]">
                <th className="pb-3 pr-4">Peminjam</th>
                <th className="pb-3 pr-4">Buku</th>
                <th className="pb-3 pr-4">Tgl pinjam</th>
                <th className="pb-3 pr-4">Jatuh tempo</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f1b16]/8">
              {filteredHistory.map((loan) => {
                const overdueDays =
                  loan.status === "dipinjam"
                    ? calculateOverdueDays(loan.dueDate)
                    : 0;
                const fine =
                  loan.status === "dikembalikan"
                    ? loan.fineAmount
                    : calculateFine(loan.dueDate, null, settings.finePerDay);

                return (
                  <tr
                    key={loan.id}
                    className="transition-colors duration-150 hover:bg-[#f7f5f0]"
                  >
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#1f1b16]">
                        {loan.studentName}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-xs text-[#7b7266]">
                        <span className="catalog-tag">{loan.studentNis}</span>
                        <span>{loan.studentClass}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#1f1b16]">
                        {loan.bookTitle}
                      </p>
                      <p className="tabular mt-0.5 font-mono text-xs text-[#7b7266]">
                        {loan.bookIsbn}
                      </p>
                    </td>
                    <td className="tabular py-3 pr-4 text-xs text-[#5e554a]">
                      {formatDate(loan.borrowDate)}
                    </td>
                    <td className="tabular py-3 pr-4 text-xs text-[#5e554a]">
                      {formatDate(loan.dueDate)}
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      {loan.status === "dikembalikan" ? (
                        <span className="inline-flex items-center gap-1.5 text-[#5e554a]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#7b7266]" />
                          <span className="tabular">
                            Kembali · {formatDate(loan.returnDate)}
                          </span>
                        </span>
                      ) : overdueDays > 0 ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#b91c1c]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#b91c1c]" />
                          <span className="tabular">
                            Terlambat {overdueDays} hr ({formatCurrency(fine)})
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#0f5c4d]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#0f5c4d]" />
                          Dipinjam
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      {loan.status === "dipinjam" ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleExtend(loan)}
                            title={`Perpanjang +${settings.defaultLoanDays} hari`}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#1f1b16]/12 bg-[#fdfcf9] px-2 text-xs font-medium text-[#5e554a] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
                          >
                            <CalendarPlus className="h-3 w-3" />+
                            {settings.defaultLoanDays} hr
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleReturn(loan)}
                            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#1f1b16]/12 bg-[#fdfcf9] px-2.5 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
                          >
                            <RotateCcw className="h-3 w-3 text-[#0f5c4d]" />
                            Kembalikan
                          </button>
                        </div>
                      ) : loan.fineAmount > 0 ? (
                        loan.finePaid ? (
                          <span className="tabular text-xs text-[#15803d]">
                            Lunas ({formatCurrency(loan.fineAmount)})
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleMarkFinePaid(loan)}
                            className="tabular inline-flex h-7 items-center gap-1 rounded-md border border-[#a16207]/30 bg-[#a16207]/8 px-2.5 text-xs font-medium text-[#a16207] transition-colors duration-150 hover:bg-[#a16207]/15"
                          >
                            Tandai lunas ({formatCurrency(loan.fineAmount)})
                          </button>
                        )
                      ) : (
                        <span className="text-xs text-[#7b7266]">Selesai</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredHistory.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-sm text-[#7b7266]"
                  >
                    Tidak ada transaksi yang sesuai filter
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
