import React, { useState } from "react";
import { useGetUserLoginLock, useUnlockUserAccount, getGetUserLoginLockQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

// Mounted only in the admin profile; the API also enforces admin access.
export function AccountLoginLock({ userId, name }: { userId: number; name: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const status = useGetUserLoginLock(userId, {
    query: { queryKey: getGetUserLoginLockQueryKey(userId), refetchInterval: 15_000, staleTime: 0 },
  });
  const unlock = useUnlockUserAccount();

  const submit = async () => {
    if (unlock.isPending) return;
    setError("");
    try {
      const result = await unlock.mutateAsync({ id: userId });
      queryClient.setQueryData(getGetUserLoginLockQueryKey(userId), result);
      await queryClient.invalidateQueries({ queryKey: getGetUserLoginLockQueryKey(userId) });
      setOpen(false);
      toast({
        title: "Account unlocked",
        description: `${name} can use their existing PIN. Training records are unchanged. A separate network login limit may still require waiting.`,
      });
    } catch {
      setError("Could not unlock the account. Try again, or sign in again as an administrator.");
    }
  };

  return (
    <div className="rounded-xl border border-border p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="status" className="text-sm">
          <span className="font-medium">Account login: </span>
          {status.isPending ? "Checking lock status…" : status.isError ? "Lock status unavailable" :
            status.data?.isLocked ? (
              <span className="text-destructive">
                Locked until {new Date(status.data.lockedUntil!).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
              </span>
            ) : "Not locked"}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => { void status.refetch(); }} disabled={status.isFetching}>
            Refresh status
          </Button>
          <Button size="sm" variant="outline" className="gap-2" onClick={() => { setError(""); setOpen(true); }}
            disabled={!status.data || status.isError || unlock.isPending}>
            <Unlock size={14} /> Unlock account
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Unlocking clears this account’s lock and failed PIN attempts, without changing its PIN or training records.
        A separate network (IP) login limit is not shown here and is not cleared; the staff member may still need to wait before signing in.
      </p>
      <Dialog open={open} onOpenChange={value => { if (!unlock.isPending) setOpen(value); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Unlock account for {name}?</DialogTitle>
            <DialogDescription>
              Keep their current PIN and training records, and clear only this account’s login lock and failed attempts.
              This does not clear a network (IP) login limit. Use Reset PIN instead if they have forgotten their PIN.
            </DialogDescription>
          </DialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button variant="outline" disabled={unlock.isPending} onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={unlock.isPending} onClick={submit}>{unlock.isPending ? "Unlocking…" : "Unlock account"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
