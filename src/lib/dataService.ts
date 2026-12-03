import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { SEED_BOOKS, SEED_LOANS, SEED_STUDENTS } from "@/lib/seedData";
import {
  calculateFine,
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

const STORAGE_KEYS = {
  books: "pustaka_books_v1",
  students: "pustaka_students_v1",
  loans: "pustaka_loans_v1",
  settings: "pustaka_settings_v1",
};

type Listener<T> = (items: T[]) => void;

const localListeners = {
  books: new Set<Listener<Book>>(),
  students: new Set<Listener<Student>>(),
  loans: new Set<Listener<Loan>>(),
  settings: new Set<(settings: LibrarySettings) => void>(),
};

function readLocal<T>(key: string, fallback: T[]): T[] {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T[];
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, data: T[], listeners: Set<Listener<T>>) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(key, JSON.stringify(data));
  }
  listeners.forEach((cb) => cb(data));
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ---------- Subscriptions ----------

export function subscribeBooks(callback: Listener<Book>): Unsubscribe {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, "books"), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Book, "id">),
      }));
      callback(items);
    });
  }

  localListeners.books.add(callback);
  callback(readLocal<Book>(STORAGE_KEYS.books, SEED_BOOKS));
  return () => {
    localListeners.books.delete(callback);
  };
}

export function subscribeStudents(callback: Listener<Student>): Unsubscribe {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, "students"), orderBy("name", "asc"));
    return onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Student, "id">),
      }));
      callback(items);
    });
  }

  localListeners.students.add(callback);
  callback(readLocal<Student>(STORAGE_KEYS.students, SEED_STUDENTS));
  return () => {
    localListeners.students.delete(callback);
  };
}

export function subscribeLoans(callback: Listener<Loan>): Unsubscribe {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, "loans"), orderBy("borrowDate", "desc"));
    return onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Loan, "id">),
      }));
      callback(items);
    });
  }

  localListeners.loans.add(callback);
  callback(readLocal<Loan>(STORAGE_KEYS.loans, SEED_LOANS));
  return () => {
    localListeners.loans.delete(callback);
  };
}

// ---------- Book CRUD ----------

export async function addBook(input: BookInput): Promise<void> {
  const now = new Date().toISOString();
  const payload = {
    ...input,
    availableStock: Math.min(input.availableStock, input.totalStock),
    createdAt: now,
    updatedAt: now,
  };

  if (isFirebaseConfigured && db) {
    await addDoc(collection(db, "books"), payload);
    return;
  }

  const current = readLocal<Book>(STORAGE_KEYS.books, SEED_BOOKS);
  const next: Book[] = [{ id: generateId("book"), ...payload }, ...current];
  writeLocal(STORAGE_KEYS.books, next, localListeners.books);
}

export async function addBooksBulk(
  inputs: BookInput[]
): Promise<BulkBookImportResult> {
  const now = new Date().toISOString();
  const skippedIsbn: string[] = [];
  const normalizeIsbn = (val: string) => val.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const existingSnap = await getDocs(collection(firestore, "books"));
    const existingSet = new Set(
      existingSnap.docs.map((d) => normalizeIsbn(String(d.data().isbn ?? "")))
    );

    const toInsert: Array<Omit<Book, "id">> = [];
    for (const item of inputs) {
      const cleanIsbn = item.isbn.trim();
      const key = normalizeIsbn(cleanIsbn);
      if (!cleanIsbn || !item.title.trim()) continue;
      if (existingSet.has(key)) {
        skippedIsbn.push(cleanIsbn);
        continue;
      }
      existingSet.add(key);
      const total = Math.max(1, Number(item.totalStock) || 1);
      toInsert.push({
        ...item,
        isbn: cleanIsbn,
        title: item.title.trim(),
        author: item.author.trim() || "Anonim",
        publisher: item.publisher.trim() || "-",
        shelfCode: item.shelfCode.trim().toUpperCase() || "RAK-A01",
        totalStock: total,
        availableStock: Math.min(total, Math.max(0, Number(item.availableStock) || total)),
        createdAt: now,
        updatedAt: now,
      });
    }

    const CHUNK_SIZE = 450;
    for (let i = 0; i < toInsert.length; i += CHUNK_SIZE) {
      const chunk = toInsert.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(firestore);
      for (const payload of chunk) {
        const ref = doc(collection(firestore, "books"));
        batch.set(ref, payload);
      }
      await batch.commit();
    }

    return { addedCount: toInsert.length, skippedIsbn };
  }

  const current = readLocal<Book>(STORAGE_KEYS.books, SEED_BOOKS);
  const existingSet = new Set(current.map((b) => normalizeIsbn(b.isbn)));
  const additions: Book[] = [];

  for (const item of inputs) {
    const cleanIsbn = item.isbn.trim();
    const key = normalizeIsbn(cleanIsbn);
    if (!cleanIsbn || !item.title.trim()) continue;
    if (existingSet.has(key)) {
      skippedIsbn.push(cleanIsbn);
      continue;
    }
    existingSet.add(key);
    const total = Math.max(1, Number(item.totalStock) || 1);
    additions.push({
      id: generateId("book"),
      ...item,
      isbn: cleanIsbn,
      title: item.title.trim(),
      author: item.author.trim() || "Anonim",
      publisher: item.publisher.trim() || "-",
      shelfCode: item.shelfCode.trim().toUpperCase() || "RAK-A01",
      totalStock: total,
      availableStock: Math.min(total, Math.max(0, Number(item.availableStock) || total)),
      createdAt: now,
      updatedAt: now,
    });
  }

  if (additions.length > 0) {
    writeLocal(STORAGE_KEYS.books, [...additions, ...current], localListeners.books);
  }

  return { addedCount: additions.length, skippedIsbn };
}

export async function updateBook(
  id: string,
  input: Partial<BookInput>
): Promise<void> {
  const now = new Date().toISOString();

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, "books", id), {
      ...input,
      updatedAt: now,
    });
    return;
  }

  const current = readLocal<Book>(STORAGE_KEYS.books, SEED_BOOKS);
  const next = current.map((b) =>
    b.id === id ? { ...b, ...input, updatedAt: now } : b
  );
  writeLocal(STORAGE_KEYS.books, next, localListeners.books);
}

export async function deleteBook(id: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, "books", id));
    return;
  }

  const current = readLocal<Book>(STORAGE_KEYS.books, SEED_BOOKS);
  const next = current.filter((b) => b.id !== id);
  writeLocal(STORAGE_KEYS.books, next, localListeners.books);
}

// ---------- Student CRUD ----------

export async function addStudent(input: StudentInput): Promise<void> {
  const cleanNis = input.nis.trim();
  const now = new Date().toISOString();

  if (isFirebaseConfigured && db) {
    await addDoc(collection(db, "students"), {
      nis: cleanNis,
      name: input.name.trim(),
      className: input.className.trim(),
      active: input.active,
      createdAt: now,
    });
    return;
  }

  const current = readLocal<Student>(STORAGE_KEYS.students, SEED_STUDENTS);
  if (current.some((s) => s.nis.toLowerCase() === cleanNis.toLowerCase())) {
    throw new Error(`Siswa dengan NIS ${cleanNis} sudah terdaftar.`);
  }
  const next: Student[] = [
    ...current,
    {
      id: generateId("student"),
      nis: cleanNis,
      name: input.name.trim(),
      className: input.className.trim(),
      active: input.active,
      createdAt: now,
    },
  ];
  writeLocal(STORAGE_KEYS.students, next, localListeners.students);
}

export async function addStudentsBulk(
  inputs: StudentInput[]
): Promise<BulkStudentImportResult> {
  const now = new Date().toISOString();
  const skippedNis: string[] = [];

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const existingSnap = await getDocs(collection(firestore, "students"));
    const existingNisSet = new Set(
      existingSnap.docs.map((d) =>
        String(d.data().nis ?? "")
          .trim()
          .toLowerCase()
      )
    );

    const toInsert: Array<{
      nis: string;
      name: string;
      className: string;
      active: boolean;
      createdAt: string;
    }> = [];

    for (const item of inputs) {
      const cleanNis = item.nis.trim();
      const key = cleanNis.toLowerCase();
      if (!cleanNis || !item.name.trim() || !item.className.trim()) {
        continue;
      }
      if (existingNisSet.has(key)) {
        skippedNis.push(cleanNis);
        continue;
      }
      existingNisSet.add(key);
      toInsert.push({
        nis: cleanNis,
        name: item.name.trim(),
        className: item.className.trim(),
        active: item.active ?? true,
        createdAt: now,
      });
    }

    // Firestore writeBatch limit is 500 ops; chunk safely at 450
    const CHUNK_SIZE = 450;
    for (let i = 0; i < toInsert.length; i += CHUNK_SIZE) {
      const chunk = toInsert.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(firestore);
      for (const payload of chunk) {
        const ref = doc(collection(firestore, "students"));
        batch.set(ref, payload);
      }
      await batch.commit();
    }

    return { addedCount: toInsert.length, skippedNis };
  }

  const current = readLocal<Student>(STORAGE_KEYS.students, SEED_STUDENTS);
  const existingNisSet = new Set(
    current.map((s) => s.nis.trim().toLowerCase())
  );
  const additions: Student[] = [];

  for (const item of inputs) {
    const cleanNis = item.nis.trim();
    const key = cleanNis.toLowerCase();
    if (!cleanNis || !item.name.trim() || !item.className.trim()) {
      continue;
    }
    if (existingNisSet.has(key)) {
      skippedNis.push(cleanNis);
      continue;
    }
    existingNisSet.add(key);
    additions.push({
      id: generateId("student"),
      nis: cleanNis,
      name: item.name.trim(),
      className: item.className.trim(),
      active: item.active ?? true,
      createdAt: now,
    });
  }

  if (additions.length > 0) {
    writeLocal(
      STORAGE_KEYS.students,
      [...current, ...additions],
      localListeners.students
    );
  }

  return { addedCount: additions.length, skippedNis };
}

export async function updateStudent(
  id: string,
  input: Partial<StudentInput>
): Promise<void> {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, "students", id), input);
    return;
  }

  const current = readLocal<Student>(STORAGE_KEYS.students, SEED_STUDENTS);
  const next = current.map((s) => (s.id === id ? { ...s, ...input } : s));
  writeLocal(STORAGE_KEYS.students, next, localListeners.students);
}

export async function deleteStudent(id: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, "students", id));
    return;
  }

  const current = readLocal<Student>(STORAGE_KEYS.students, SEED_STUDENTS);
  const next = current.filter((s) => s.id !== id);
  writeLocal(STORAGE_KEYS.students, next, localListeners.students);
}

// ---------- Circulation (Borrow & Return) ----------

export async function borrowBook(params: {
  student: Student;
  book: Book;
  durationDays: number;
  notes?: string;
}): Promise<void> {
  const { student, book, durationDays, notes } = params;
  const borrowDate = new Date();
  const dueDate = new Date(borrowDate);
  dueDate.setDate(dueDate.getDate() + Math.max(1, durationDays));

  const loanPayload: Omit<Loan, "id"> = {
    bookId: book.id,
    bookTitle: book.title,
    bookIsbn: book.isbn,
    studentId: student.id,
    studentNis: student.nis,
    studentName: student.name,
    studentClass: student.className,
    borrowDate: borrowDate.toISOString(),
    dueDate: dueDate.toISOString(),
    returnDate: null,
    status: "dipinjam",
    fineAmount: 0,
    notes: notes?.trim() || "",
  };

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const bookRef = doc(firestore, "books", book.id);
    const loanRef = doc(collection(firestore, "loans"));
    await runTransaction(firestore, async (tx) => {
      const bookSnap = await tx.get(bookRef);
      if (!bookSnap.exists()) {
        throw new Error("Buku tidak ditemukan di database.");
      }
      const currentStock = Number(bookSnap.data().availableStock ?? 0);
      if (currentStock <= 0) {
        throw new Error("Stok buku sedang kosong.");
      }
      tx.update(bookRef, {
        availableStock: currentStock - 1,
        updatedAt: borrowDate.toISOString(),
      });
      tx.set(loanRef, loanPayload);
    });
    return;
  }

  const books = readLocal<Book>(STORAGE_KEYS.books, SEED_BOOKS);
  const targetBook = books.find((b) => b.id === book.id);
  if (!targetBook || targetBook.availableStock <= 0) {
    throw new Error("Stok buku sedang kosong.");
  }

  const updatedBooks = books.map((b) =>
    b.id === book.id
      ? {
          ...b,
          availableStock: Math.max(0, b.availableStock - 1),
          updatedAt: borrowDate.toISOString(),
        }
      : b
  );
  const loans = readLocal<Loan>(STORAGE_KEYS.loans, SEED_LOANS);
  const updatedLoans: Loan[] = [
    { id: generateId("loan"), ...loanPayload },
    ...loans,
  ];

  writeLocal(STORAGE_KEYS.books, updatedBooks, localListeners.books);
  writeLocal(STORAGE_KEYS.loans, updatedLoans, localListeners.loans);
}

export async function returnBook(
  loan: Loan,
  finePerDay: number = DEFAULT_LIBRARY_SETTINGS.finePerDay
): Promise<{ fineAmount: number }> {
  const nowIso = new Date().toISOString();
  const fineAmount = calculateFine(loan.dueDate, nowIso, finePerDay);
  const finePaid = fineAmount === 0;

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const loanRef = doc(firestore, "loans", loan.id);
    const bookRef = doc(firestore, "books", loan.bookId);

    await runTransaction(firestore, async (tx) => {
      const loanSnap = await tx.get(loanRef);
      if (!loanSnap.exists()) {
        throw new Error("Data peminjaman tidak ditemukan.");
      }
      if (loanSnap.data().status === "dikembalikan") {
        throw new Error("Buku ini sudah dikembalikan.");
      }
      const bookSnap = await tx.get(bookRef);
      tx.update(loanRef, {
        status: "dikembalikan",
        returnDate: nowIso,
        fineAmount,
        finePaid,
      });
      if (bookSnap.exists()) {
        const data = bookSnap.data();
        const nextStock = Math.min(
          Number(data.totalStock ?? 1),
          Number(data.availableStock ?? 0) + 1
        );
        tx.update(bookRef, {
          availableStock: nextStock,
          updatedAt: nowIso,
        });
      }
    });

    return { fineAmount };
  }

  const loans = readLocal<Loan>(STORAGE_KEYS.loans, SEED_LOANS);
  const updatedLoans = loans.map((l) =>
    l.id === loan.id
      ? {
          ...l,
          status: "dikembalikan" as const,
          returnDate: nowIso,
          fineAmount,
          finePaid,
        }
      : l
  );

  const books = readLocal<Book>(STORAGE_KEYS.books, SEED_BOOKS);
  const updatedBooks = books.map((b) =>
    b.id === loan.bookId
      ? {
          ...b,
          availableStock: Math.min(b.totalStock, b.availableStock + 1),
          updatedAt: nowIso,
        }
      : b
  );

  writeLocal(STORAGE_KEYS.loans, updatedLoans, localListeners.loans);
  writeLocal(STORAGE_KEYS.books, updatedBooks, localListeners.books);
  return { fineAmount };
}

export async function extendLoan(loan: Loan, extraDays: number): Promise<void> {
  const baseDate = new Date(loan.dueDate);
  const now = new Date();
  const start = baseDate > now ? baseDate : now;
  start.setDate(start.getDate() + Math.max(1, extraDays));
  const nextDueDate = start.toISOString();
  const nextRenewCount = (loan.renewCount ?? 0) + 1;

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, "loans", loan.id), {
      dueDate: nextDueDate,
      renewCount: nextRenewCount,
    });
    return;
  }

  const loans = readLocal<Loan>(STORAGE_KEYS.loans, SEED_LOANS);
  const updated = loans.map((l) =>
    l.id === loan.id
      ? { ...l, dueDate: nextDueDate, renewCount: nextRenewCount }
      : l
  );
  writeLocal(STORAGE_KEYS.loans, updated, localListeners.loans);
}

export async function markFinePaid(loanId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, "loans", loanId), {
      finePaid: true,
    });
    return;
  }

  const loans = readLocal<Loan>(STORAGE_KEYS.loans, SEED_LOANS);
  const updated = loans.map((l) =>
    l.id === loanId ? { ...l, finePaid: true } : l
  );
  writeLocal(STORAGE_KEYS.loans, updated, localListeners.loans);
}

export async function promoteStudentsByClass(params: {
  fromClass: string;
  action: "promote" | "graduate";
  toClass?: string;
}): Promise<{ affectedCount: number }> {
  const { fromClass, action, toClass } = params;
  const cleanFrom = fromClass.trim();
  const cleanTo = toClass?.trim() ?? "";

  if (action === "promote" && !cleanTo) {
    throw new Error("Nama kelas tujuan wajib diisi.");
  }

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const q = query(
      collection(firestore, "students"),
      where("className", "==", cleanFrom),
      where("active", "==", true)
    );
    const snap = await getDocs(q);
    if (snap.empty) return { affectedCount: 0 };

    const CHUNK_SIZE = 450;
    const docs = snap.docs;
    for (let i = 0; i < docs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(firestore);
      for (const d of docs.slice(i, i + CHUNK_SIZE)) {
        if (action === "promote") {
          batch.update(d.ref, { className: cleanTo });
        } else {
          batch.update(d.ref, { active: false });
        }
      }
      await batch.commit();
    }
    return { affectedCount: docs.length };
  }

  const current = readLocal<Student>(STORAGE_KEYS.students, SEED_STUDENTS);
  let affectedCount = 0;
  const next = current.map((s) => {
    if (s.active && s.className.trim() === cleanFrom) {
      affectedCount += 1;
      return action === "promote"
        ? { ...s, className: cleanTo }
        : { ...s, active: false };
    }
    return s;
  });

  if (affectedCount > 0) {
    writeLocal(STORAGE_KEYS.students, next, localListeners.students);
  }
  return { affectedCount };
}

// ---------- Library Settings ----------

function readLocalSettings(): LibrarySettings {
  if (typeof window === "undefined") return DEFAULT_LIBRARY_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_LIBRARY_SETTINGS;
    return { ...DEFAULT_LIBRARY_SETTINGS, ...(JSON.parse(raw) as Partial<LibrarySettings>) };
  } catch {
    return DEFAULT_LIBRARY_SETTINGS;
  }
}

export function subscribeSettings(
  callback: (settings: LibrarySettings) => void
): Unsubscribe {
  if (isFirebaseConfigured && db) {
    return onSnapshot(
      doc(db, "settings", "library"),
      (snap) => {
        if (snap.exists()) {
          callback({
            ...DEFAULT_LIBRARY_SETTINGS,
            ...(snap.data() as Partial<LibrarySettings>),
          });
        } else {
          callback(DEFAULT_LIBRARY_SETTINGS);
        }
      },
      () => {
        callback(DEFAULT_LIBRARY_SETTINGS);
      }
    );
  }

  localListeners.settings.add(callback);
  callback(readLocalSettings());
  return () => {
    localListeners.settings.delete(callback);
  };
}

export async function saveSettings(settings: LibrarySettings): Promise<void> {
  const sanitized: LibrarySettings = {
    libraryName:
      settings.libraryName?.trim() || DEFAULT_LIBRARY_SETTINGS.libraryName,
    schoolName: settings.schoolName.trim() || DEFAULT_LIBRARY_SETTINGS.schoolName,
    schoolLogo: settings.schoolLogo?.trim() || "",
    finePerDay: Math.max(0, Math.round(Number(settings.finePerDay) || 0)),
    maxBooksPerStudent: Math.max(
      1,
      Math.round(Number(settings.maxBooksPerStudent) || 1)
    ),
    defaultLoanDays: Math.max(
      1,
      Math.round(Number(settings.defaultLoanDays) || 7)
    ),
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, "settings", "library"), sanitized, { merge: true });
    return;
  }

  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(sanitized));
  }
  localListeners.settings.forEach((cb) => cb(sanitized));
}

export function resetDemoData(): void {
  if (isFirebaseConfigured) return;
  writeLocal(STORAGE_KEYS.books, SEED_BOOKS, localListeners.books);
  writeLocal(STORAGE_KEYS.students, SEED_STUDENTS, localListeners.students);
  writeLocal(STORAGE_KEYS.loans, SEED_LOANS, localListeners.loans);
}
