import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Eye, EyeOff, UserRound } from "lucide-react";
import logo from "@assets/Unique_logo_nov_1780934385763.png";
import type { LoginCredentials } from "@/hooks/use-current-user";

const REMEMBERED_NAME_KEY = "uh_remembered_name";

interface SelectUserPageProps {
  onLogin: (credentials: LoginCredentials) => Promise<{ ok: boolean; error?: string; name?: string }>;
}

function readRememberedName(): string {
  try {
    return window.localStorage.getItem(REMEMBERED_NAME_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

export default function SelectUserPage({ onLogin }: SelectUserPageProps) {
  const [rememberedName, setRememberedName] = useState<string>(() => readRememberedName());
  const [name, setName] = useState<string>(() => readRememberedName());
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const initials = (fullName: string) =>
    fullName
      .trim()
      .split(/\s+/)
      .map(n => n[0] ?? "")
      .join("")
      .substring(0, 2)
      .toUpperCase() || "UH";

  const handleSwitchPerson = () => {
    try {
      window.localStorage.removeItem(REMEMBERED_NAME_KEY);
    } catch {
    }
    setRememberedName("");
    setName("");
    setPin("");
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = (rememberedName || name).trim();
    if (!trimmedName || !pin) return;

    setSubmitting(true);
    setError("");
    const result = await onLogin({ name: trimmedName, pin });
    setSubmitting(false);

    if (result.ok) {
      try {
        if (rememberMe) {
          window.localStorage.setItem(REMEMBERED_NAME_KEY, result.name ?? trimmedName);
        } else {
          window.localStorage.removeItem(REMEMBERED_NAME_KEY);
        }
      } catch {
      }
      return;
    }

    setError(result.error ?? "Name or PIN not recognised");
    setPin("");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-start pt-12 px-4 pb-16">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <img src={logo} alt="Unique Homecare" className="h-12 w-auto object-contain" />
        </div>

        <div className="text-center mb-6">
          <h1 className="text-2xl font-serif font-bold text-foreground mb-1">
            {rememberedName ? "Welcome back" : "Sign in to your training"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {rememberedName
              ? "Enter your PIN to continue."
              : "Enter your full name and PIN to access your training."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {rememberedName ? (
            <div className="flex items-center justify-between gap-3 p-4 rounded-xl border border-border bg-card">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 shrink-0 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-primary font-semibold text-sm">
                    {initials(rememberedName)}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate" data-testid="text-remembered-name">
                    {rememberedName}
                  </p>
                  <p className="text-xs text-muted-foreground">Remembered on this device</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSwitchPerson}
                className="text-xs font-medium text-primary hover:underline shrink-0"
                data-testid="button-switch-person"
              >
                Not you?
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="login-full-name">Full name</Label>
              <div className="relative">
                <UserRound className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                <Input
                  id="login-full-name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Jane Smith"
                  value={name}
                  onChange={e => { setName(e.target.value); setError(""); }}
                  className="pl-9 h-11 text-base"
                  autoFocus
                  maxLength={120}
                  data-testid="input-login-name"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="login-pin">PIN</Label>
            <div className="relative">
              <Input
                id="login-pin"
                type={showPin ? "text" : "password"}
                inputMode="numeric"
                autoComplete="current-password"
                placeholder="Enter your PIN"
                value={pin}
                onChange={e => { setPin(e.target.value); setError(""); }}
                className="pr-10 h-11 text-center text-lg tracking-widest"
                autoFocus={Boolean(rememberedName)}
                maxLength={20}
                data-testid="input-login-pin"
              />
              <button
                type="button"
                onClick={() => setShowPin(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
                aria-label={showPin ? "Hide PIN" : "Show PIN"}
              >
                {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {!rememberedName && (
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="remember-me"
                checked={rememberMe}
                onCheckedChange={(checked) => setRememberMe(checked === true)}
                data-testid="checkbox-remember-me"
              />
              <Label htmlFor="remember-me" className="text-sm font-normal text-muted-foreground cursor-pointer">
                Remember my name on this device
              </Label>
            </div>
          )}

          {error && (
            <p className="text-sm text-destructive text-center font-medium" role="alert" data-testid="text-login-error">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full h-11 text-base"
            disabled={!(rememberedName || name.trim()) || !pin || submitting}
            data-testid="button-sign-in"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <p className="text-xs text-muted-foreground text-center mt-6">
          First time signing in or forgotten your PIN? Contact your manager.
        </p>
      </div>
    </div>
  );
}
