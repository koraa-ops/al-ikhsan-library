"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  addBook,
  addBooksBulk,
  addStudent,
  addStudentsBulk,
  borrowBook,
  deleteBook,
  deleteStudent,
  extendLoan,
  markFinePaid,
  promoteStudentsByClass,
  resetDemoData,
  returnBook,
  saveSettings,
  subscribeBooks,
  subscribeLoans,
  subscribeSettings,
  subscribeStudents,
  updateBook,
  updateStudent,
} from "@/lib/dataService";
import {
  DEFAULT_LIBRARY_SETTINGS,
  type Book,
  type BookInput,
  type BulkBookImportResult,
  type BulkStudentImportResult,
  type LibrarySettings,
  type Loan,
  type Student,
  type StudentInput,
} from "@/types/library";

interface LibraryContextValue {
  books: Book[];
  students: Student[];
  loans: Loan[];
  settings: LibrarySettings;
  loading: boolean;
  mode: "firebase" | "demo";
  addBook: (input: BookInput) => Promise<void>;
  addBooksBulk: (inputs: BookInput[]) => Promise<BulkBookImportResult>;
  updateBook: (id: string, input: Partial<BookInput>) => Promise<void>;
  deleteBook: (id: string) => Promise<void>;
  addStudent: (input: StudentInput) => Promise<void>;
  addStudentsBulk: (inputs: StudentInput[]) => Promise<BulkStudentImportResult>;
  updateStudent: (id: string, input: Partial<StudentInput>) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  promoteStudentsByClass: (params: {
    fromClass: string;
    action: "promote" | "graduate";
    toClass?: string;
  }) => Promise<{ affectedCount: number }>;
  borrowBook: (params: {
    student: Student;
    book: Book;
    durationDays: number;
    notes?: string;
  }) => Promise<void>;
  returnBook: (loan: Loan) => Promise<{ fineAmount: number }>;
  extendLoan: (loan: Loan, extraDays: number) => Promise<void>;
  markFinePaid: (loanId: string) => Promise<void>;
  saveSettings: (settings: LibrarySettings) => Promise<void>;
  resetDemoData: () => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [books, setBooks] = useState<Book[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [settings, setSettings] = useState<LibrarySettings>(
    DEFAULT_LIBRARY_SETTINGS
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 3) {
        setLoading(false);
      }
    };

    const unsubBooks = subscribeBooks((items) => {
      setBooks(items);
      markLoaded();
    });
    const unsubStudents = subscribeStudents((items) => {
      setStudents(items);
      markLoaded();
    });
    const unsubLoans = subscribeLoans((items) => {
      setLoans(items);
      markLoaded();
    });
    const unsubSettings = subscribeSettings((next) => {
      setSettings(next);
    });

    return () => {
      unsubBooks();
      unsubStudents();
      unsubLoans();
      unsubSettings();
    };
  }, []);

  const handleReturnBook = useCallback(
    (loan: Loan) => returnBook(loan, settings.finePerDay),
    [settings.finePerDay]
  );

  const value = useMemo<LibraryContextValue>(
    () => ({
      books,
      students,
      loans,
      settings,
      loading,
      mode: isFirebaseConfigured ? "firebase" : "demo",
      addBook,
      addBooksBulk,
      updateBook,
      deleteBook,
      addStudent,
      addStudentsBulk,
      updateStudent,
      deleteStudent,
      promoteStudentsByClass,
      borrowBook,
      returnBook: handleReturnBook,
      extendLoan,
      markFinePaid,
      saveSettings,
      resetDemoData,
    }),
    [books, students, loans, settings, loading, handleReturnBook]
  );

  return (
    <LibraryContext.Provider value={value}>
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error("useLibrary harus digunakan di dalam LibraryProvider");
  }
  return ctx;
}
