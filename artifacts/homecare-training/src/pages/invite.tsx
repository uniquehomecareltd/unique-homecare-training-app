import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import logo from "@assets/Unique_logo_nov_1780934385763.png";

interface InvitePageProps {
  token: string;
  onAccepted: () => void;
}

export default function InvitePage({ token, onAccepted }: InvitePageProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/auth/invites/${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("This invite link is invalid or has expired.");
        return res.json() as Promise<{ name: string; email: string }>;
      })
      .then((data) => {
        setName(data.name);
        setEmail(data.email);
        setLoading(false);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "This invite link is invalid or has expired.");
        setLoading(false);
      });
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/auth/invites/${encodeURIComponent(token)}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({} as { error?: string }));
        throw new Error(body.error ?? "Could not set your password.");
      }
      onAccepted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not set your password.");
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
          <h1 className="text-2xl font-serif font-bold text-foreground mb-1">Set your password</h1>
          <p className="text-sm text-muted-foreground">
            {loading ? "Checking your invite…" : name ? `Welcome, ${name}. Choose a password for ${email}.` : "Use the invite from your manager to finish setting up your account."}
          </p>
        </div>
        {error && !name ? (
          <p className="text-sm text-destructive text-center font-medium" role="alert">{error}</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="invite-password">Password</Label>
              <Input
                id="invite-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                className="h-11"
                disabled={loading || !name}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invite-confirm">Confirm password</Label>
              <Input
                id="invite-confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => { setConfirm(e.target.value); setError(""); }}
                className="h-11"
                disabled={loading || !name}
              />
            </div>
            {error && (
              <p className="text-sm text-destructive text-center font-medium" role="alert">{error}</p>
            )}
            <Button type="submit" className="w-full h-11" disabled={loading || !name || submitting}>
              {submitting ? "Saving…" : "Save password and sign in"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
