import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import logo from "@assets/Unique_logo_nov_1780934385763.png";

interface ChangePinPageProps {
  onSuccess: () => void;
  onSignOut: () => void;
}

export default function ChangePinPage({ onSuccess, onSignOut }: ChangePinPageProps) {
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (newPin.length < 4) {
      setError("New PIN must be at least 4 characters");
      return;
    }
    if (newPin !== confirmPin) {
      setError("New PINs do not match");
      return;
    }

    setSubmitting(true);
    try {
      const r = await fetch("/api/auth/change-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPin, newPin }),
      });
      if (r.ok) {
        onSuccess();
      } else {
        const body = await r.json() as { error?: string };
        setError(body.error ?? "Failed to change PIN");
        setCurrentPin("");
        setNewPin("");
        setConfirmPin("");
      }
    } catch {
      setError("Network error — please try again");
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

        <div className="flex justify-center mb-4">
          <div className="rounded-full bg-primary/10 p-4">
            <ShieldCheck className="text-primary" size={32} />
          </div>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-foreground mb-2">Set your personal PIN</h1>
          <p className="text-sm text-muted-foreground">
            Your account is using a temporary PIN. Please set a private one before continuing.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Current PIN</label>
            <div className="relative">
              <Input
                type={showCurrent ? "text" : "password"}
                inputMode="numeric"
                placeholder="Current PIN"
                value={currentPin}
                onChange={e => { setCurrentPin(e.target.value); setError(""); }}
                className="pr-10"
                autoFocus
                maxLength={20}
              />
              <button
                type="button"
                onClick={() => setShowCurrent(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
              >
                {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">New PIN</label>
            <div className="relative">
              <Input
                type={showNew ? "text" : "password"}
                inputMode="numeric"
                placeholder="New PIN (min. 4 characters)"
                value={newPin}
                onChange={e => { setNewPin(e.target.value); setError(""); }}
                className="pr-10"
                maxLength={20}
              />
              <button
                type="button"
                onClick={() => setShowNew(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
              >
                {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Confirm new PIN</label>
            <Input
              type="password"
              inputMode="numeric"
              placeholder="Confirm new PIN"
              value={confirmPin}
              onChange={e => { setConfirmPin(e.target.value); setError(""); }}
              maxLength={20}
            />
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={!currentPin || !newPin || !confirmPin || submitting}
          >
            {submitting ? "Saving…" : "Set new PIN"}
          </Button>
        </form>

        <button
          onClick={onSignOut}
          className="mt-4 w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
