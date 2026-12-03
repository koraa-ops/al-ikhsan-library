"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertCircle, BookOpen, CheckCircle2, Lock } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { AuthSplashLoader, ButtonSpinner } from "@/components/LoadingStates";
import { DEMO_CREDENTIALS, useAuth } from "@/lib/AuthContext";

const PUBLIC_PATHS = ["/katalog"];

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, authLoading, mode, login, resetPassword } = useAuth();
  const isPublicRoute = PUBLIC_PATHS.some((p) => pathname.startsWith(p));
  const [email, setEmail] = useState(
    mode === "demo" ? DEMO_CREDENTIALS.email : ""
  );
  const [password, setPassword] = useState(
    mode === "demo" ? DEMO_CREDENTIALS.password : ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  if (isPublicRoute) {
    return <>{children}</>;
  }

  if (authLoading) {
    return <AuthSplashLoader label="Memeriksa sesi petugas" />;
  }

  if (user) {
    return <>{children}</>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setInfoMessage(null);
    try {
      await login(email, password);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal masuk. Periksa kembali email dan kata sandi.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    setResetting(true);
    setError(null);
    setInfoMessage(null);
    try {
      await resetPassword(email);
      setInfoMessage(
        `Tautan reset kata sandi telah dikirim ke ${email.trim()}. Periksa kotak masuk atau folder spam.`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengirim email reset kata sandi.";
      setError(msg);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f7f5f0] p-6 text-[#1f1b16]">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <BrandMark size="lg" />
          <div>
            <p className="text-base font-medium leading-tight text-[#1f1b16]">
              Lentera Ilmu
            </p>
            <p className="text-xs text-[#7b7266]">
              Perpustakaan Digital MTs Al Ikhsan Beji
            </p>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6">
          <h1 className="text-lg font-medium text-[#1f1b16]">Masuk petugas</h1>
          <p className="mt-1 text-xs text-[#5e554a]">
            {mode === "firebase"
              ? "Gunakan akun petugas Firebase yang terdaftar"
              : "Mode demo lokal aktif — akun demo sudah terisi otomatis"}
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#b91c1c]/20 bg-[#b91c1c]/6 px-3 py-2 text-xs text-[#b91c1c]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#15803d]/20 bg-[#15803d]/6 px-3 py-2 text-xs text-[#15803d]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                Email petugas
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="petugas@mtsalikhsanbeji.sch.id"
                className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-[#5e554a]">
                  Kata sandi
                </label>
                {mode === "firebase" && (
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={handleResetPassword}
                    className="text-xs font-medium text-[#0f5c4d] transition-colors duration-150 hover:text-[#0b473b] disabled:opacity-50"
                  >
                    {resetting ? "Mengirim" : "Lupa kata sandi?"}
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b] disabled:opacity-50"
            >
              {submitting ? (
                <ButtonSpinner className="h-4 w-4" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
              {submitting ? "Memproses" : "Masuk ke perpustakaan"}
            </button>
          </form>

          {mode === "demo" && (
            <div className="mt-4 rounded-lg border border-[#1f1b16]/8 bg-[#f7f5f0] p-3 text-xs text-[#5e554a]">
              <p className="font-medium text-[#1f1b16]">Akun demo petugas</p>
              <p className="mt-1 font-mono text-xs">
                {DEMO_CREDENTIALS.email} / {DEMO_CREDENTIALS.password}
              </p>
            </div>
          )}

          <div className="mt-4 border-t border-[#1f1b16]/8 pt-4 text-center">
            <Link
              href="/katalog"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0f5c4d] transition-colors duration-150 hover:text-[#0b473b]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Buka katalog buku siswa (tanpa login)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
