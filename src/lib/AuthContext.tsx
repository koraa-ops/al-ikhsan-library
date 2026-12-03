"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { auth, isFirebaseConfigured } from "@/lib/firebase";

const DEMO_AUTH_KEY = "pustaka_demo_auth_v1";

export const DEMO_CREDENTIALS = {
  email: "petugas@mtsalikhsanbeji.sch.id",
  password: "pustaka123",
  displayName: "Petugas Lentera Ilmu",
};

export interface LibrarianUser {
  email: string;
  displayName: string;
  isDemo: boolean;
}

interface AuthContextValue {
  user: LibrarianUser | null;
  authLoading: boolean;
  mode: "firebase" | "demo";
  login: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<LibrarianUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
        if (fbUser) {
          setUser({
            email: fbUser.email ?? DEMO_CREDENTIALS.email,
            displayName: fbUser.displayName ?? DEMO_CREDENTIALS.displayName,
            isDemo: false,
          });
        } else {
          setUser(null);
        }
        setAuthLoading(false);
      });
      return () => unsubscribe();
    }

    // Mode Demo Lokal: cek sesi tersimpan di localStorage
    try {
      const saved = window.localStorage.getItem(DEMO_AUTH_KEY);
      if (saved) {
        setUser(JSON.parse(saved) as LibrarianUser);
      }
    } catch {
      // Ignore storage errors
    }
    setAuthLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();

    if (isFirebaseConfigured && auth) {
      await signInWithEmailAndPassword(auth, cleanEmail, password);
      return;
    }

    if (
      cleanEmail !== DEMO_CREDENTIALS.email ||
      password !== DEMO_CREDENTIALS.password
    ) {
      throw new Error(
        `Email atau kata sandi salah. Gunakan akun demo: ${DEMO_CREDENTIALS.email} / ${DEMO_CREDENTIALS.password}`
      );
    }

    const demoUser: LibrarianUser = {
      email: DEMO_CREDENTIALS.email,
      displayName: DEMO_CREDENTIALS.displayName,
      isDemo: true,
    };
    window.localStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
  };

  const resetPassword = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      throw new Error("Masukkan email petugas terlebih dahulu");
    }
    if (isFirebaseConfigured && auth) {
      await sendPasswordResetEmail(auth, cleanEmail);
      return;
    }
    throw new Error(
      `Mode demo tidak mengirim email. Gunakan sandi demo: ${DEMO_CREDENTIALS.password}`
    );
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
      return;
    }
    window.localStorage.removeItem(DEMO_AUTH_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        mode: isFirebaseConfigured ? "firebase" : "demo",
        login,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider");
  }
  return ctx;
}
