import React, { useState, useRef, useEffect } from "react";
import logo from "@assets/Unique_logo_nov_1780934385763.png";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Delete } from "lucide-react";

interface PinEntryProps {
  onVerified: () => void;
}

export default function PinEntry({ onVerified }: PinEntryProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleDigit = (d: string) => {
    if (pin.length >= 6) return;
    const next = pin + d;
    setPin(next);
    setError("");
    if (next.length === 6) verify(next);
  };

  const handleDelete = () => {
    setPin(p => p.slice(0, -1));
    setError("");
  };

  const verify = async (value: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: value }),
      });
      if (res.ok) {
        sessionStorage.setItem("uh_pin_verified", "1");
        onVerified();
      } else {
        setPin("");
        setError("Incorrect PIN — please try again");
        setShake(true);
        setTimeout(() => setShake(false), 600);
      }
    } catch {
      setPin("");
      setError("Could not connect — please try again");
    } finally {
      setLoading(false);
    }
  };

  const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-xs">
        <div className="flex justify-center mb-8">
          <img src={logo} alt="Unique Homecare" className="h-12 w-auto object-contain" />
        </div>

        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck size={24} className="text-primary" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-foreground mb-1">Enter PIN</h1>
          <p className="text-sm text-muted-foreground">Enter your 6-digit team access PIN to continue</p>
        </div>

        {/* Dot indicators */}
        <div className={`flex justify-center gap-3 mb-6 transition-all ${shake ? "animate-[shake_0.5s_ease-in-out]" : ""}`}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-150 ${
                i < pin.length
                  ? "bg-primary border-primary scale-110"
                  : "bg-transparent border-border"
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="text-center text-sm text-destructive mb-4 font-medium">{error}</p>
        )}

        {/* Hidden input for keyboard on mobile */}
        <input
          ref={inputRef}
          type="tel"
          inputMode="numeric"
          value={pin}
          onChange={e => {
            const val = e.target.value.replace(/\D/g, "").slice(0, 6);
            setPin(val);
            setError("");
            if (val.length === 6) verify(val);
          }}
          className="sr-only"
          aria-label="PIN input"
        />

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-3">
          {digits.map((d, i) => {
            if (d === "") return <div key={i} />;
            if (d === "del") {
              return (
                <button
                  key={i}
                  onClick={handleDelete}
                  disabled={loading || pin.length === 0}
                  className="h-14 rounded-xl border border-border bg-card hover:bg-muted active:scale-95 transition-all flex items-center justify-center text-muted-foreground disabled:opacity-40"
                  aria-label="Delete"
                >
                  <Delete size={18} />
                </button>
              );
            }
            return (
              <button
                key={i}
                onClick={() => handleDigit(d)}
                disabled={loading || pin.length >= 6}
                className="h-14 rounded-xl border border-border bg-card hover:bg-primary/5 hover:border-primary/40 active:scale-95 transition-all text-xl font-semibold text-foreground disabled:opacity-40"
              >
                {loading && pin.length === 6 ? "·" : d}
              </button>
            );
          })}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Ask your manager if you don't have the PIN
        </p>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
      `}</style>
    </div>
  );
}
