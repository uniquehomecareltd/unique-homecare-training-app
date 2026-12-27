import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import logo from "@assets/Unique_logo_nov_1780934385763.png";

export default function OwnerSetupPage() {
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "done" | "closed">("loading");
  const [message, setMessage] = useState("Checking owner setup…");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/owner-setup/status", { credentials: "include", cache: "no-store" })
      .then(async (res) => {
        const body = await res.json().catch(() => null as { error?: string; available?: boolean; expired?: boolean } | null);
        if (res.status === 403) throw new Error(body?.error ?? "Only the app owner can use owner setup.");
        if (!res.ok) throw new Error(body?.error ?? "Could not check owner setup.");
        if (!body || typeof body.available !== "boolean") {
          throw new Error("Could not check owner setup.");
        }
        if (body.available) {
          setStatus("ready");
          setMessage("Set or reset a 6-digit manager PIN for Michelle Thompson.");
          return;
        }
        setStatus("closed");
        setMessage(body.expired ? "Owner setup has expired." : "Could not check owner setup.");
      })
      .catch((err: unknown) => {
        setStatus("closed");
        setMessage("");
        setError(err instanceof Error ? err.message : "Could not check owner setup.");
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      setError("Enter a 6-digit PIN.");
      return;
    }
    if (pin !== confirm) {
      setError("PINs do not match.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/owner-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({ pin }),
      });
      const body = await res.json().catch(() => ({} as { error?: string }));
      if (!res.ok) throw new Error(body.error ?? "Could not save the manager PIN.");
      setStatus("done");
      setMessage("Michelle Thompson's manager PIN is saved. Sign in with her full name and this PIN.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the manager PIN.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-start pt-12 px-4 pb-16">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <img src={logo} alt="Unique Homecare" className="h-12 w-auto object-contain" />
        </div>
        <div className="text-center mb-6">
          <h1 className="text-2xl font-serif font-bold text-foreground mb-1">Owner setup</h1>
          {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
        </div>
        {status === "ready" && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="owner-pin">Manager PIN</Label>
              <Input
                id="owner-pin"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                value={pin}
                onChange={(e) => { setPin(e.target.value); setError(""); }}
                className="h-11 text-center tracking-widest"
                maxLength={6}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="owner-pin-confirm">Confirm PIN</Label>
              <Input
                id="owner-pin-confirm"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => { setConfirm(e.target.value); setError(""); }}
                className="h-11 text-center tracking-widest"
                maxLength={6}
              />
            </div>
            {error && <p className="text-sm text-destructive text-center font-medium" role="alert">{error}</p>}
            <Button type="submit" className="w-full h-11" disabled={submitting}>
              {submitting ? "Saving…" : "Save manager PIN"}
            </Button>
          </form>
        )}
        {status !== "ready" && error && (
          <p className="text-sm text-destructive text-center font-medium" role="alert">{error}</p>
        )}
        {(status === "done" || status === "closed") && (
          <Button className="w-full h-11 mt-4" onClick={() => window.location.assign("/")}>
            Go to sign in
          </Button>
        )}
      </div>
    </div>
  );
}
