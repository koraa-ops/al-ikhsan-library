import React from "react";

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
}

/**
 * Flat mark Lentera Ilmu: lentera sederhana + halaman buku terbuka
 */
export function BrandLogoIcon({ className = "h-5 w-5", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Lantern top ring & cap */}
      <path
        d="M9.5 4.75H14.5M12 3V4.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Lantern body */}
      <path
        d="M8.5 7.25C8.5 5.87 9.62 4.75 11 4.75H13C14.38 4.75 15.5 5.87 15.5 7.25V12.5H8.5V7.25Z"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="currentColor"
        fillOpacity="0.18"
      />
      {/* Inner flame */}
      <path
        d="M12 7.5C12 7.5 13.25 8.85 13.25 9.85C13.25 10.54 12.69 11.1 12 11.1C11.31 11.1 10.75 10.54 10.75 9.85C10.75 8.85 12 7.5 12 7.5Z"
        fill="currentColor"
      />
      {/* Open book base */}
      <path
        d="M3.5 15.5C3.5 14.95 3.95 14.5 4.5 14.5H9.25C10.77 14.5 12 15.73 12 17.25V20C12 19.17 11.33 18.5 10.5 18.5H4.5C3.95 18.5 3.5 18.05 3.5 17.5V15.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M20.5 15.5C20.5 14.95 20.05 14.5 19.5 14.5H14.75C13.23 14.5 12 15.73 12 17.25V20C12 19.17 12.67 18.5 13.5 18.5H19.5C20.05 18.5 20.5 18.05 20.5 17.5V15.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

/**
 * Dashboard Perpustakaan: grid ringkasan tenang (1.5 stroke, currentColor)
 */
export function DashboardLibraryIcon({
  className = "h-[18px] w-[18px]",
  ...props
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <rect
        x="3.5"
        y="3.5"
        width="7.5"
        height="8.5"
        rx="1.75"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect
        x="13"
        y="3.5"
        width="7.5"
        height="5.5"
        rx="1.75"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect
        x="13"
        y="11"
        width="7.5"
        height="9.5"
        rx="1.75"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect
        x="3.5"
        y="14"
        width="7.5"
        height="6.5"
        rx="1.75"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

/**
 * Pemindai Barcode NIS: bingkai viewfinder + garis barcode (1.5 stroke, currentColor)
 */
export function BarcodeNisIcon({
  className = "h-[18px] w-[18px]",
  ...props
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M3.5 7.5V5.5C3.5 4.395 4.395 3.5 5.5 3.5H7.5M16.5 3.5H18.5C19.605 3.5 20.5 4.395 20.5 5.5V7.5M20.5 16.5V18.5C20.5 19.605 19.605 20.5 18.5 20.5H16.5M7.5 20.5H5.5C4.395 20.5 3.5 19.605 3.5 18.5V16.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M7.75 8.5V15.5M10.5 8.5V15.5M13.5 8.5V15.5M16.25 8.5V15.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Rak Buku Perpustakaan: dua buku tegak + satu buku miring (1.5 stroke, currentColor)
 */
export function BookshelfStackIcon({
  className = "h-[18px] w-[18px]",
  ...props
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <rect
        x="3.75"
        y="4.75"
        width="4.25"
        height="14.5"
        rx="1"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect
        x="8"
        y="3.75"
        width="4.75"
        height="15.5"
        rx="1"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M14.2 5.4C14 4.8 14.35 4.15 14.95 3.95L16.9 3.4C17.5 3.2 18.15 3.55 18.35 4.15L20.9 17.55C21.1 18.15 20.75 18.8 20.15 19L18.2 19.55C17.6 19.75 16.95 19.4 16.75 18.8L14.2 5.4Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M2.75 20.25H21.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Kartu Pelajar Siswa: kartu identitas + strip barcode NIS (1.5 stroke, currentColor)
 */
export function StudentCardIcon({
  className = "h-[18px] w-[18px]",
  ...props
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <rect
        x="3"
        y="4.5"
        width="18"
        height="15"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle
        cx="8.5"
        cy="10"
        r="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M5.75 15C6.2 13.7 7.2 13 8.5 13C9.8 13 10.8 13.7 11.25 15"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M13.5 9.25H18M13.5 12H17"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M13.75 14.5V16.5M15.75 14.5V16.5M17.75 14.5V16.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Import Excel: lembar spreadsheet (1.5 stroke, currentColor)
 */
export function ExcelImportIcon({
  className = "h-[18px] w-[18px]",
  ...props
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M6 3.5H14.25L19.5 8.75V19C19.5 19.828 18.828 20.5 18 20.5H6C5.172 20.5 4.5 19.828 4.5 19V5C4.5 4.172 5.172 3.5 6 3.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M14 3.5V9H19.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 13H16.5M7.5 16.5H16.5M11.5 10.75V18.25"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Input Banyak Sekaligus: tabel multi-baris (1.5 stroke, currentColor)
 */
export function BulkRowsIcon({
  className = "h-[18px] w-[18px]",
  ...props
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <rect
        x="3.5"
        y="4.5"
        width="17"
        height="15"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M3.5 9.5H20.5M3.5 14.5H13.5M9 4.5V19.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M17.25 14.75V18.25M15.5 16.5H19"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
