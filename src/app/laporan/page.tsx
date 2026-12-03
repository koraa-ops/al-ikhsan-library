"use client";

import React, { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { ReportSkeleton } from "@/components/LoadingStates";
import { useLibrary } from "@/lib/LibraryContext";
import {
  calculateFine,
  calculateOverdueDays,
  formatCurrency,
  formatDate,
} from "@/types/library";

type PeriodFilter = "30d" | "6m" | "all";

export default function LaporanPage() {
  const { books, loans, settings, loading } = useLibrary();
  const [period, setPeriod] = useState<PeriodFilter>("6m");

  const filteredLoans = useMemo(() => {
    if (period === "all") return loans;
    const now = new Date();
    const cutoff = new Date(now);
    if (period === "30d") {
      cutoff.setDate(cutoff.getDate() - 30);
    } else {
      cutoff.setMonth(cutoff.getMonth() - 6);
    }
    return loans.filter((l) => new Date(l.borrowDate) >= cutoff);
  }, [loans, period]);

  const stats = useMemo(() => {
    const total = filteredLoans.length;
    const returned = filteredLoans.filter((l) => l.status === "dikembalikan");
    const onTimeReturned = returned.filter(
      (l) => calculateOverdueDays(l.dueDate, l.returnDate) === 0
    );
    const onTimeRate =
      returned.length > 0
        ? Math.round((onTimeReturned.length / returned.length) * 100)
        : 100;

    let paidFineTotal = 0;
    let unpaidFineTotal = 0;
    const unpaidItems: Array<{
      id: string;
      studentName: string;
      studentNis: string;
      studentClass: string;
      bookTitle: string;
      amount: number;
      status: string;
    }> = [];

    for (const loan of filteredLoans) {
      if (loan.status === "dikembalikan") {
        if (loan.fineAmount > 0) {
          if (loan.finePaid) {
            paidFineTotal += loan.fineAmount;
          } else {
            unpaidFineTotal += loan.fineAmount;
            unpaidItems.push({
              id: loan.id,
              studentName: loan.studentName,
              studentNis: loan.studentNis,
              studentClass: loan.studentClass,
              bookTitle: loan.bookTitle,
              amount: loan.fineAmount,
              status: "Belum lunas",
            });
          }
        }
      } else {
        const runningFine = calculateFine(
          loan.dueDate,
          null,
          settings.finePerDay
        );
        if (runningFine > 0) {
          unpaidFineTotal += runningFine;
          unpaidItems.push({
            id: loan.id,
            studentName: loan.studentName,
            studentNis: loan.studentNis,
            studentClass: loan.studentClass,
            bookTitle: loan.bookTitle,
            amount: runningFine,
            status: "Berjalan (terlambat)",
          });
        }
      }
    }

    return {
      total,
      returnedCount: returned.length,
      onTimeRate,
      paidFineTotal,
      unpaidFineTotal,
      unpaidItems,
    };
  }, [filteredLoans, settings.finePerDay]);

  // Monthly loan trend for the last 6 months
  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const buckets: Array<{ key: string; label: string; count: number; isCurrent: boolean }> =
      [];

    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("id-ID", { month: "short" });
      buckets.push({ key, label, count: 0, isCurrent: i === 0 });
    }

    const bucketMap = new Map(buckets.map((b) => [b.key, b]));
    for (const loan of loans) {
      const d = new Date(loan.borrowDate);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const target = bucketMap.get(key);
      if (target) target.count += 1;
    }

    const maxCount = Math.max(1, ...buckets.map((b) => b.count));
    return { buckets, maxCount };
  }, [loans]);

  // Top 5 Most Borrowed Books
  const topBooks = useMemo(() => {
    const counts = new Map<
      string,
      { bookId: string; title: string; shelfCode: string; count: number }
    >();
    const bookById = new Map(books.map((b) => [b.id, b]));

    for (const loan of filteredLoans) {
      const existing = counts.get(loan.bookId);
      if (existing) {
        existing.count += 1;
      } else {
        const b = bookById.get(loan.bookId);
        counts.set(loan.bookId, {
          bookId: loan.bookId,
          title: loan.bookTitle,
          shelfCode: b?.shelfCode ?? "-",
          count: 1,
        });
      }
    }

    const sorted = Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const max = Math.max(1, sorted[0]?.count ?? 1);
    return { items: sorted, max };
  }, [filteredLoans, books]);

  // Top 5 Most Active Readers
  const topReaders = useMemo(() => {
    const counts = new Map<
      string,
      { nis: string; name: string; className: string; count: number }
    >();

    for (const loan of filteredLoans) {
      const key = loan.studentNis;
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, {
          nis: loan.studentNis,
          name: loan.studentName,
          className: loan.studentClass,
          count: 1,
        });
      }
    }

    const sorted = Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const max = Math.max(1, sorted[0]?.count ?? 1);
    return { items: sorted, max };
  }, [filteredLoans]);

  const handleExportReport = async () => {
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();

    const summarySheet = XLSX.utils.json_to_sheet([
      { Indikator: "Perpustakaan", Nilai: settings.libraryName },
      { Indikator: "Madrasah / Instansi", Nilai: settings.schoolName },
      {
        Indikator: "Periode Laporan",
        Nilai:
          period === "30d"
            ? "30 Hari Terakhir"
            : period === "6m"
              ? "6 Bulan Terakhir"
              : "Semua Waktu",
      },
      { Indikator: "Total Peminjaman", Nilai: stats.total },
      { Indikator: "Pengembalian Selesai", Nilai: stats.returnedCount },
      { Indikator: "Rasio Tepat Waktu (%)", Nilai: `${stats.onTimeRate}%` },
      { Indikator: "Total Denda Lunas (Rp)", Nilai: stats.paidFineTotal },
      {
        Indikator: "Total Denda Belum Lunas (Rp)",
        Nilai: stats.unpaidFineTotal,
      },
    ]);
    summarySheet["!cols"] = [{ wch: 28 }, { wch: 28 }];
    XLSX.utils.book_append_sheet(wb, summarySheet, "Ringkasan");

    const booksSheet = XLSX.utils.json_to_sheet(
      topBooks.items.map((b, idx) => ({
        Peringkat: idx + 1,
        "Judul Buku": b.title,
        "Kode Rak": b.shelfCode,
        "Total Dipinjam": b.count,
      }))
    );
    booksSheet["!cols"] = [{ wch: 10 }, { wch: 32 }, { wch: 12 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, booksSheet, "Buku Terpopuler");

    const readersSheet = XLSX.utils.json_to_sheet(
      topReaders.items.map((s, idx) => ({
        Peringkat: idx + 1,
        NIS: s.nis,
        "Nama Siswa": s.name,
        Kelas: s.className,
        "Jumlah Peminjaman": s.count,
      }))
    );
    readersSheet["!cols"] = [
      { wch: 10 },
      { wch: 14 },
      { wch: 24 },
      { wch: 14 },
      { wch: 18 },
    ];
    XLSX.utils.book_append_sheet(wb, readersSheet, "Siswa Teraktif");

    const detailSheet = XLSX.utils.json_to_sheet(
      filteredLoans.map((l) => ({
        "Tgl Pinjam": formatDate(l.borrowDate),
        "Jatuh Tempo": formatDate(l.dueDate),
        "Tgl Kembali": formatDate(l.returnDate),
        NIS: l.studentNis,
        "Nama Siswa": l.studentName,
        Kelas: l.studentClass,
        "Judul Buku": l.bookTitle,
        Status: l.status === "dikembalikan" ? "Dikembalikan" : "Dipinjam",
        "Denda (Rp)":
          l.status === "dikembalikan"
            ? l.fineAmount
            : calculateFine(l.dueDate, null, settings.finePerDay),
      }))
    );
    XLSX.utils.book_append_sheet(wb, detailSheet, "Detail Transaksi");

    const stamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `rekap-laporan-perpustakaan-${stamp}.xlsx`);
  };

  if (loading) {
    return <ReportSkeleton />;
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      {/* Printable Official Letterhead */}
      <div className="hidden items-center gap-4 border-b border-[#1f1b16]/20 pb-4 print:flex">
        <BrandMark logoUrl={settings.schoolLogo} size="lg" />
        <div>
          <p className="text-base font-medium text-[#1f1b16]">
            Perpustakaan {settings.libraryName} — {settings.schoolName}
          </p>
          <p className="text-xs text-[#5e554a]">
            Laporan sirkulasi & statistik perpustakaan · Dicetak{" "}
            {formatDate(new Date().toISOString())}
          </p>
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#1f1b16]/8 pb-6 sm:flex-row sm:items-end print:hidden">
        <div>
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#1f1b16]">
            Laporan & statistik
          </h1>
          <p className="mt-1 text-sm text-[#5e554a]">
            Rekap sirkulasi, tren peminjaman, buku terpopuler, dan status denda{" "}
            {settings.libraryName} · {settings.schoolName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <div className="inline-flex rounded-lg bg-[#f1eee7] p-1 text-xs">
            {(
              [
                ["30d", "30 hari"],
                ["6m", "6 bulan"],
                ["all", "Semua"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriod(key)}
                className={`h-7 rounded-md px-3 font-medium transition-colors duration-150 ${
                  period === key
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
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3.5 text-sm font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
          >
            <Printer className="h-4 w-4 text-[#5e554a]" />
            Cetak
          </button>

          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b]"
          >
            <Download className="h-4 w-4" />
            Export Excel
          </button>
        </div>
      </div>

      {/* 4 Compact Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card rounded-xl p-5">
          <p className="text-[13px] text-[#5e554a]">Total peminjaman</p>
          <p className="tabular mt-3 text-[32px] font-medium leading-none text-[#1f1b16]">
            {stats.total}
          </p>
          <p className="tabular mt-2 text-xs text-[#7b7266]">
            {stats.returnedCount} transaksi telah dikembalikan
          </p>
        </div>

        <div className="surface-card rounded-xl p-5">
          <p className="text-[13px] text-[#5e554a]">Pengembalian tepat waktu</p>
          <p className="tabular mt-3 text-[32px] font-medium leading-none text-[#1f1b16]">
            {stats.onTimeRate}%
          </p>
          <p className="mt-2 text-xs text-[#7b7266]">
            Dari total buku yang dikembalikan
          </p>
        </div>

        <div className="surface-card rounded-xl p-5">
          <p className="text-[13px] text-[#5e554a]">Denda lunas</p>
          <p className="tabular mt-3 text-[28px] font-medium leading-none text-[#15803d]">
            {formatCurrency(stats.paidFineTotal)}
          </p>
          <p className="mt-2 text-xs text-[#7b7266]">
            Sudah dibayar pada periode ini
          </p>
        </div>

        <div className="surface-card rounded-xl p-5">
          <p className="text-[13px] text-[#5e554a]">Denda belum lunas</p>
          <p
            className={`tabular mt-3 text-[28px] font-medium leading-none ${
              stats.unpaidFineTotal > 0 ? "text-[#b91c1c]" : "text-[#1f1b16]"
            }`}
          >
            {formatCurrency(stats.unpaidFineTotal)}
          </p>
          <p className="tabular mt-2 text-xs text-[#7b7266]">
            {stats.unpaidItems.length} transaksi perlu penyelesaian
          </p>
        </div>
      </div>

      {/* Main Chart (2/3) + Top Books (1/3) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="surface-card rounded-xl p-6 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#1f1b16]/8 pb-4">
            <div>
              <h2 className="text-base font-medium text-[#1f1b16]">
                Tren peminjaman 6 bulan terakhir
              </h2>
              <p className="mt-0.5 text-xs text-[#7b7266]">
                Jumlah transaksi peminjaman per bulan (bulan berjalan disorot)
              </p>
            </div>
          </div>

          <div className="mt-6">
            <svg
              viewBox="0 0 600 240"
              className="h-60 w-full overflow-visible"
              role="img"
              aria-label="Grafik tren peminjaman 6 bulan terakhir"
            >
              {/* Muted horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 200 - ratio * 170;
                const tickVal = Math.round(monthlyTrend.maxCount * ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1="36"
                      y1={y}
                      x2="588"
                      y2={y}
                      stroke="rgba(31,27,22,0.08)"
                      strokeWidth="1"
                    />
                    <text
                      x="28"
                      y={y + 4}
                      textAnchor="end"
                      fill="#7b7266"
                      fontSize="11"
                      fontFamily="monospace"
                    >
                      {tickVal}
                    </text>
                  </g>
                );
              })}

              {/* Bars */}
              {monthlyTrend.buckets.map((bucket, idx) => {
                const slotWidth = 540 / monthlyTrend.buckets.length;
                const barWidth = 44;
                const x = 44 + idx * slotWidth + (slotWidth - barWidth) / 2;
                const height = (bucket.count / monthlyTrend.maxCount) * 170;
                const y = 200 - height;
                return (
                  <g key={bucket.key}>
                    <rect
                      x={x}
                      y={Math.min(y, 198)}
                      width={barWidth}
                      height={Math.max(height, 2)}
                      rx="4"
                      fill={bucket.isCurrent ? "#0f5c4d" : "#d8d3c8"}
                    />
                    <text
                      x={x + barWidth / 2}
                      y={Math.min(y, 196) - 8}
                      textAnchor="middle"
                      fill={bucket.isCurrent ? "#0f5c4d" : "#5e554a"}
                      fontSize="11"
                      fontFamily="monospace"
                      fontWeight={bucket.isCurrent ? "600" : "400"}
                    >
                      {bucket.count}
                    </text>
                    <text
                      x={x + barWidth / 2}
                      y="224"
                      textAnchor="middle"
                      fill="#7b7266"
                      fontSize="12"
                    >
                      {bucket.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Top 5 Books */}
        <section className="surface-card rounded-xl p-6">
          <div className="border-b border-[#1f1b16]/8 pb-4">
            <h2 className="text-base font-medium text-[#1f1b16]">
              Buku paling sering dipinjam
            </h2>
            <p className="mt-0.5 text-xs text-[#7b7266]">
              5 judul dengan sirkulasi tertinggi
            </p>
          </div>

          {topBooks.items.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#7b7266]">
              Belum ada data peminjaman pada periode ini
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {topBooks.items.map((book) => {
                const pct = Math.round((book.count / topBooks.max) * 100);
                return (
                  <div key={book.bookId}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[#1f1b16]">
                        {book.title}
                      </span>
                      <span className="tabular shrink-0 font-mono text-[#5e554a]">
                        {book.count}x
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ebe7de]">
                        <div
                          className="h-full rounded-full bg-[#0f5c4d]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="catalog-tag">{book.shelfCode}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row: Top Readers (1/2) + Unpaid Fines (1/2) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="surface-card rounded-xl p-6">
          <div className="border-b border-[#1f1b16]/8 pb-4">
            <h2 className="text-base font-medium text-[#1f1b16]">
              Siswa paling aktif membaca
            </h2>
            <p className="mt-0.5 text-xs text-[#7b7266]">
              Berdasarkan frekuensi peminjaman pada periode terpilih
            </p>
          </div>

          {topReaders.items.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#7b7266]">
              Belum ada data siswa pada periode ini
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {topReaders.items.map((student) => {
                const pct = Math.round((student.count / topReaders.max) * 100);
                return (
                  <div key={student.nis}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-medium text-[#1f1b16]">
                          {student.name}
                        </span>
                        <span className="text-[#7b7266]">
                          {student.className}
                        </span>
                      </div>
                      <span className="tabular shrink-0 font-mono text-[#5e554a]">
                        {student.count} buku
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ebe7de]">
                        <div
                          className="h-full rounded-full bg-[#0f5c4d]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="catalog-tag">{student.nis}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="surface-card rounded-xl p-6">
          <div className="border-b border-[#1f1b16]/8 pb-4">
            <h2 className="text-base font-medium text-[#1f1b16]">
              Rekap denda belum lunas
            </h2>
            <p className="mt-0.5 text-xs text-[#7b7266]">
              Termasuk denda berjalan dari buku yang sedang terlambat
            </p>
          </div>

          {stats.unpaidItems.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#7b7266]">
              Semua denda telah lunas atau tidak ada keterlambatan
            </p>
          ) : (
            <div className="divide-y divide-[#1f1b16]/8">
              {stats.unpaidItems.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#1f1b16]">
                      {item.studentName}{" "}
                      <span className="font-normal text-[#7b7266]">
                        ({item.studentClass})
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-[#5e554a]">
                      {item.bookTitle}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="tabular font-mono font-medium text-[#b91c1c]">
                      {formatCurrency(item.amount)}
                    </p>
                    <p className="text-xs text-[#7b7266]">{item.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
