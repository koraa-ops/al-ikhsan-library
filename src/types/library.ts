export interface Book {
  id: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  year: number;
  category: string;
  shelfCode: string;
  totalStock: number;
  availableStock: number;
  coverColor: string;
  coverImage?: string;
  createdAt: string;
  updatedAt: string;
}

export type BookInput = Omit<Book, "id" | "createdAt" | "updatedAt">;

export interface Student {
  id: string;
  nis: string;
  name: string;
  className: string;
  active: boolean;
  createdAt: string;
}

export type StudentInput = Omit<Student, "id" | "createdAt">;

export interface BulkStudentImportResult {
  addedCount: number;
  skippedNis: string[];
}

export interface BulkBookImportResult {
  addedCount: number;
  skippedIsbn: string[];
}

export type LoanStatus = "dipinjam" | "dikembalikan";

export interface LibrarySettings {
  libraryName: string;
  schoolName: string;
  schoolLogo?: string;
  finePerDay: number;
  maxBooksPerStudent: number;
  defaultLoanDays: number;
}

export const DEFAULT_LIBRARY_SETTINGS: LibrarySettings = {
  libraryName: "Lentera Ilmu",
  schoolName: "MTs Al Ikhsan Beji",
  schoolLogo: "",
  finePerDay: 1000,
  maxBooksPerStudent: 3,
  defaultLoanDays: 7,
};

export interface Loan {
  id: string;
  bookId: string;
  bookTitle: string;
  bookIsbn: string;
  studentId: string;
  studentNis: string;
  studentName: string;
  studentClass: string;
  borrowDate: string;
  dueDate: string;
  returnDate?: string | null;
  status: LoanStatus;
  fineAmount: number;
  finePaid?: boolean;
  renewCount?: number;
  notes?: string;
}

export const BOOK_CATEGORIES = [
  "Pelajaran",
  "Fiksi & Sastra",
  "Sains & Teknologi",
  "Sejarah & Budaya",
  "Referensi & Kamus",
  "Biografi",
  "Pengembangan Diri",
  "Lainnya",
] as const;

export const COVER_COLORS = [
  "#0f766e", // teal
  "#1d4ed8", // blue
  "#7c3aed", // violet
  "#b45309", // amber
  "#be123c", // rose
  "#15803d", // green
  "#334155", // slate
  "#0369a1", // sky
] as const;

export const FINE_PER_DAY = 1000; // Rp 1.000 per hari keterlambatan

export function calculateOverdueDays(dueDateIso: string, referenceDateIso?: string | null): number {
  const due = new Date(dueDateIso);
  const ref = referenceDateIso ? new Date(referenceDateIso) : new Date();
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const refDay = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const diffMs = refDay.getTime() - dueDay.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

export function calculateFine(
  dueDateIso: string,
  referenceDateIso?: string | null,
  finePerDay: number = FINE_PER_DAY
): number {
  return calculateOverdueDays(dueDateIso, referenceDateIso) * finePerDay;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(isoString?: string | null): string {
  if (!isoString) return "-";
  return new Date(isoString).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
