"use client";

import React, { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";
import { Printer, X } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { useLibrary } from "@/lib/LibraryContext";
import type { Student } from "@/types/library";

interface NisBarcodeCardProps {
  student: Student;
  onClose: () => void;
}

export default function NisBarcodeCard({
  student,
  onClose,
}: NisBarcodeCardProps) {
  const { settings } = useLibrary();
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    try {
      JsBarcode(svgRef.current, student.nis, {
        format: "CODE128",
        lineColor: "#1f1b16",
        width: 2,
        height: 56,
        displayValue: true,
        fontSize: 13,
        font: "monospace",
        margin: 8,
        background: "#ffffff",
      });
    } catch {
      // Fallback if NIS contains unsupported characters
    }
  }, [student.nis]);

  const initials = student.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1b16]/45 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#1f1b16]/12 bg-[#fdfcf9] p-6 shadow-[0_8px_24px_rgba(31,27,22,0.16)]">
        <div className="mb-4 flex items-center justify-between print:hidden">
          <h3 className="text-base font-medium text-[#1f1b16]">
            Kartu anggota perpustakaan
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7b7266] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Physical Library Card Moment */}
        <div
          id="printable-student-card"
          className="overflow-hidden rounded-xl border border-[#1f1b16]/16 bg-[#fdfcf9] shadow-[0_4px_16px_rgba(31,27,22,0.08)]"
        >
          <div className="flex items-center justify-between bg-[#0f5c4d] px-5 py-3.5 text-[#fdfcf9]">
            <div className="flex items-center gap-2.5">
              <BrandMark logoUrl={settings.schoolLogo} size="md" inverted />
              <div>
                <p className="text-sm font-medium leading-tight">
                  {settings.libraryName}
                </p>
                <p className="text-xs text-[#fdfcf9]/85">
                  {settings.schoolName}
                </p>
              </div>
            </div>
            <span className="tabular font-mono text-xs text-[#fdfcf9]/85">
              Kartu anggota
            </span>
          </div>

          <div className="p-5">
            <div className="flex items-center gap-4 border-b border-[#1f1b16]/10 pb-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#1f1b16]/10 bg-[#f1eee7] text-sm font-medium text-[#0f5c4d]">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-medium text-[#1f1b16]">
                  {student.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5e554a]">
                  <span>{student.className}</span>
                  <span className="text-[#7b7266]">·</span>
                  <span className="catalog-tag">{student.nis}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col items-center rounded-lg border border-[#1f1b16]/10 bg-white p-2">
              <svg ref={svgRef} className="max-w-full" />
            </div>
            <p className="mt-2.5 text-center text-xs text-[#7b7266]">
              Pindai barcode NIS untuk peminjaman dan pengembalian buku
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-4 text-sm font-medium text-[#5e554a] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b]"
          >
            <Printer className="h-4 w-4" />
            Cetak kartu
          </button>
        </div>
      </div>
    </div>
  );
}
