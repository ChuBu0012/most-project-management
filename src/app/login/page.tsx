"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "รหัสผ่านไม่ถูกต้อง");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-12">
      <div className="ray absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="mesh-glow absolute inset-0" aria-hidden="true" />

      <div className="spring-in relative z-10 w-full max-w-sm rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface-frosted)] p-6 backdrop-blur-md shadow-[var(--overlay-shadow)]">
        <h1 className="mb-5 text-lg font-semibold tracking-tight">
          <span className="text-gradient [--from:#fb7185] [--to:#a78bfa]">Project Catalog</span>
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="owner-password"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              รหัสผ่าน
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id="owner-password"
                type="password"
                autoFocus
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-pink-400"
              />
            </div>
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-[var(--radius-sm)] border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500"
            >
              {error}
            </p>
          ) : null}

          <Button type="submit" variant="primary" disabled={loading} className="w-full">
            {loading ? "กำลังตรวจสอบ..." : "เข้าสู่ระบบ"}
          </Button>
        </form>
      </div>
    </main>
  );
}
