import React, { useState } from "react";
import { useResetUserPin, getGetUserLoginLockQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export function ResetPinDialog({ userId, name }: { userId: number; name: string }) {
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const reset = useResetUserPin();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const changeOpen = (value: boolean) => {
    if (reset.isPending) return;
    setOpen(value);
    setPin("");
    setConfirmation("");
    setError("");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (reset.isPending) return;
    setError("");
    if (pin.length < 4 || pin.length > 20 || !pin.trim()) {
      setError("Use a temporary PIN between 4 and 20 characters.");
      return;
    }
    if (pin !== confirmation) {
      setError("The temporary PINs do not match.");
      return;
    }
    try {
      await reset.mutateAsync({ id: userId, data: { newPin: pin } });
      void queryClient.invalidateQueries({ queryKey: getGetUserLoginLockQueryKey(userId) });
      setPin("");
      setConfirmation("");
      setOpen(false);
      toast({
        title: "PIN reset and account unlocked",
        description: `${name} can sign in with the temporary PIN and must then choose a new one. Share it privately.`,
      });
    } catch {
      setPin("");
      setConfirmation("");
      setError("Could not reset the PIN. Please try again. If this continues, sign in again as an administrator.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <Button variant="outline" size="sm" className="gap-2 shrink-0" onClick={() => changeOpen(true)}>
        <KeyRound size={14} /> Reset PIN
      </Button>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reset PIN for {name}</DialogTitle>
          <DialogDescription>
            Set a temporary PIN and clear the account’s login lock. They must choose a new PIN when they next sign in. Training records will not change.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="temporary-pin">Temporary PIN</Label>
            <Input id="temporary-pin" type="password" inputMode="numeric" autoComplete="new-password" maxLength={20}
              value={pin} onChange={e => setPin(e.target.value)} disabled={reset.isPending} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-temporary-pin">Confirm temporary PIN</Label>
            <Input id="confirm-temporary-pin" type="password" inputMode="numeric" autoComplete="new-password" maxLength={20}
              value={confirmation} onChange={e => setConfirmation(e.target.value)} disabled={reset.isPending} />
          </div>
          <p className="text-sm text-muted-foreground">Share the temporary PIN privately. It cannot be retrieved after this dialog closes.</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={reset.isPending} onClick={() => changeOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={reset.isPending || !pin || !confirmation}>
              {reset.isPending ? "Resetting…" : "Reset PIN and unlock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
