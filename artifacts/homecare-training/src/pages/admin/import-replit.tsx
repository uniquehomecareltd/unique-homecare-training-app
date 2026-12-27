import React, { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

interface ImportResult {
  dryRun: boolean;
  tables: Array<Record<string, unknown>>;
  unknownTables: string[];
  skippedTables: string[];
  errors: string[];
  dataFileSha256?: string;
}

async function fileSha256(file: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export default function ImportReplitPage() {
  const [tokenFile, setTokenFile] = useState<File | null>(null);
  const [dataFile, setDataFile] = useState<File | null>(null);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [resultText, setResultText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [cleanDryRunHash, setCleanDryRunHash] = useState<string | null>(null);
  const [dataFileHash, setDataFileHash] = useState<string | null>(null);

  const canImportReal = Boolean(dataFile && cleanDryRunHash && dataFileHash && cleanDryRunHash === dataFileHash);

  const countsText = useMemo(() => {
    if (!counts) return "Choose the import token file to load current row counts.";
    return Object.entries(counts).map(([table, count]) => `${table}: ${count}`).join("\n");
  }, [counts]);

  async function loadStatus(file: File) {
    const body = new FormData();
    body.append("tokenFile", file);
    const res = await fetch("/api/admin/import-replit/status-file", {
      method: "POST",
      credentials: "include",
      body,
    });
    const payload = await res.json().catch(() => ({} as { error?: string; tables?: Record<string, number> }));
    if (!res.ok) throw new Error(payload.error ?? "Could not load status.");
    setCounts(payload.tables ?? {});
  }

  async function runImport(dryRun: boolean) {
    if (!tokenFile || !dataFile) {
      setError("Choose both the import token file and the data file.");
      return;
    }
    if (dataFile.size > 32 * 1024 * 1024) {
      setError("The data file must be 32 MB or smaller.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const hash = await fileSha256(dataFile);
      setDataFileHash(hash);
      const body = new FormData();
      body.append("tokenFile", tokenFile);
      body.append("dataFile", dataFile);
      body.append("dryRun", dryRun ? "true" : "false");
      const res = await fetch("/api/admin/import-replit/upload", {
        method: "POST",
        credentials: "include",
        body,
      });
      const payload = await res.json().catch(() => ({} as ImportResult & { error?: string }));
      if (!res.ok) {
        setCleanDryRunHash(null);
        setResultText(JSON.stringify(payload, null, 2));
        throw new Error(payload.error ?? "Import request failed.");
      }
      setResultText(JSON.stringify(payload, null, 2));
      if (dryRun && (!payload.errors || payload.errors.length === 0)) {
        setCleanDryRunHash(hash);
      } else if (dryRun) {
        setCleanDryRunHash(null);
      }
      await loadStatus(tokenFile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import request failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Import Replit data</h1>
        <p className="text-sm text-muted-foreground mt-1">Manager-only. The token file is checked on the server and is never shown.</p>
      </div>

      <pre className="whitespace-pre-wrap rounded-xl border border-border bg-card p-4 text-sm">{countsText}</pre>

      <div className="space-y-2">
        <Label htmlFor="import-token-file">Import token file</Label>
        <input
          id="import-token-file"
          type="file"
          accept=".txt,text/plain"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            setTokenFile(file);
            setCleanDryRunHash(null);
            setError("");
            if (file) {
              void loadStatus(file).catch((err: unknown) => {
                setCounts(null);
                setError(err instanceof Error ? err.message : "Could not load status.");
              });
            }
          }}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="import-data-file">Data file</Label>
        <input
          id="import-data-file"
          type="file"
          accept=".json,application/json"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            setDataFile(file);
            setCleanDryRunHash(null);
            setDataFileHash(null);
            setError("");
          }}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="button" disabled={busy} onClick={() => void runImport(true)}>
          Check (dry run)
        </Button>
        <Button type="button" disabled={busy || !canImportReal} onClick={() => void runImport(false)}>
          Import for real
        </Button>
      </div>

      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      {resultText && <pre className="whitespace-pre-wrap rounded-xl border border-border bg-card p-4 text-sm">{resultText}</pre>}
    </div>
  );
}
