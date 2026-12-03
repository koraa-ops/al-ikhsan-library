"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import BrandMark from "@/components/BrandMark";

/**
 * 1. Branded Auth / Initial Splash Loader
 */
export function AuthSplashLoader({
  label = "Memeriksa sesi petugas",
}: {
  label?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7f5f0] p-6 text-[#1f1b16]">
      <div className="flex flex-col items-center">
        <BrandMark size="lg" />
        <p className="mt-4 text-base font-medium tracking-tight text-[#1f1b16]">
          Lentera Ilmu
        </p>
        <p className="mt-0.5 text-xs text-[#7b7266]">MTs Al Ikhsan Beji</p>

        <div className="mt-5 h-1 w-40 overflow-hidden rounded-full bg-[#e3ded3]">
          <div className="splash-track h-full w-2/5 rounded-full bg-[#0f5c4d]" />
        </div>
        <p className="mt-3 text-xs text-[#7b7266]">{label}</p>
      </div>
    </div>
  );
}

/**
 * 2. Top Route Navigation Progress Bar (muncul halus saat berpindah halaman)
 */
export function RouteProgressBar() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href === pathname) return;
      setVisible(true);
      setProgress(35);
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [pathname]);

  useEffect(() => {
    if (!visible) return;
    const t1 = window.setTimeout(() => setProgress(75), 140);
    return () => window.clearTimeout(t1);
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    setProgress(100);
    const t = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 220);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 bg-transparent print:hidden"
    >
      <div
        className="h-full bg-[#0f5c4d] transition-[width,opacity] duration-200 ease-out"
        style={{ width: `${progress}%`, opacity: progress === 100 ? 0 : 1 }}
      />
    </div>
  );
}

/**
 * 3. Inline Button Spinner (halus, 14px, mengikuti warna teks tombol)
 */
export function ButtonSpinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`animate-spin ${className}`}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="2.5"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 4. Dashboard Skeleton Screen
 */
export function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#1f1b16]/8 pb-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="skeleton-bar h-3 w-48 rounded" />
          <div className="skeleton-bar h-7 w-64 rounded-md" />
          <div className="skeleton-bar h-4 w-80 max-w-full rounded" />
        </div>
        <div className="flex gap-2">
          <div className="skeleton-bar h-9 w-28 rounded-lg" />
          <div className="skeleton-bar h-9 w-36 rounded-lg" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="surface-card rounded-xl p-5">
            <div className="skeleton-bar h-3.5 w-24 rounded" />
            <div className="skeleton-bar mt-3 h-8 w-16 rounded-md" />
            <div className="skeleton-bar mt-3 h-3 w-36 rounded" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="surface-card rounded-xl p-6 lg:col-span-2">
          <div className="skeleton-bar h-4 w-36 rounded" />
          <div className="mt-5 space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-4 border-t border-[#1f1b16]/8 pt-4"
              >
                <div className="space-y-2">
                  <div className="skeleton-bar h-4 w-56 rounded" />
                  <div className="skeleton-bar h-3 w-40 rounded" />
                </div>
                <div className="skeleton-bar h-4 w-28 rounded" />
              </div>
            ))}
          </div>
        </div>

        <div className="surface-card rounded-xl p-6">
          <div className="skeleton-bar h-4 w-32 rounded" />
          <div className="mt-5 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="flex items-center gap-3 border-t border-[#1f1b16]/8 pt-3"
              >
                <div className="skeleton-bar h-11 w-8 shrink-0 rounded-md" />
                <div className="flex-1 space-y-1.5">
                  <div className="skeleton-bar h-3.5 w-3/4 rounded" />
                  <div className="skeleton-bar h-3 w-1/2 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 5. OPAC Book Grid Skeleton
 */
export function CatalogGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="surface-card rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="skeleton-bar h-14 w-10 shrink-0 rounded-md" />
            <div className="flex-1 space-y-2">
              <div className="skeleton-bar h-4 w-4/5 rounded" />
              <div className="skeleton-bar h-3 w-1/2 rounded" />
              <div className="skeleton-bar h-3 w-2/3 rounded" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-[#1f1b16]/8 pt-3">
            <div className="skeleton-bar h-5 w-20 rounded" />
            <div className="skeleton-bar h-4 w-20 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * 6. Report & Chart Skeleton
 */
export function ReportSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div className="flex justify-between border-b border-[#1f1b16]/8 pb-6">
        <div className="space-y-2">
          <div className="skeleton-bar h-7 w-56 rounded-md" />
          <div className="skeleton-bar h-4 w-80 max-w-full rounded" />
        </div>
        <div className="skeleton-bar hidden h-9 w-48 rounded-lg sm:block" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="surface-card rounded-xl p-5">
            <div className="skeleton-bar h-3.5 w-28 rounded" />
            <div className="skeleton-bar mt-3 h-8 w-24 rounded-md" />
            <div className="skeleton-bar mt-3 h-3 w-36 rounded" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="surface-card rounded-xl p-6 lg:col-span-2">
          <div className="skeleton-bar h-4 w-48 rounded" />
          <div className="mt-8 flex h-48 items-end justify-around gap-4 px-4">
            {[45, 70, 55, 85, 60, 95].map((h, idx) => (
              <div
                key={idx}
                className="skeleton-bar w-10 rounded-t"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
        <div className="surface-card rounded-xl p-6">
          <div className="skeleton-bar h-4 w-40 rounded" />
          <div className="mt-5 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-2">
                <div className="skeleton-bar h-3.5 w-3/4 rounded" />
                <div className="skeleton-bar h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 7. Table Rows Skeleton (untuk Katalog Buku & Data Siswa)
 */
export function TableRowsSkeleton({
  rows = 5,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <tr key={rowIdx}>
          {Array.from({ length: cols }).map((__, colIdx) => (
            <td key={colIdx} className="px-4 py-4">
              <div
                className="skeleton-bar h-4 rounded"
                style={{ width: colIdx === 0 ? "75%" : "60%" }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
