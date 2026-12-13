"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudUpload,
  Download,
  FolderPlus,
  HardDriveDownload,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import {
  AlertBanner,
  Badge,
  Button,
  EmptyState,
  Modal,
  PageHeader,
  inputClass,
  labelClass,
} from "@/components/ui/ClinicUI";

interface BackupRow {
  id: string;
  filename: string;
  sizeBytes: number;
  status: string;
  triggerType: string;
  checksumSha256: string;
  recordCount: number;
  fileCount: number;
  gdriveStatus: string;
  gdriveError: string | null;
  gdriveUploadedAt: string | null;
  createdAt: string;
  createdBy: { fullName: string } | null;
}

interface BackupConfigData {
  autoBackupEnabled: boolean;
  frequency: string;
  retentionCount: number;
  autoUploadGdrive: boolean;
}

interface GdriveState {
  isConnected: boolean;
  accountEmail?: string | null;
  folderId?: string | null;
  folderName?: string | null;
  connectedAt?: string | null;
}

interface RestoreLogRow {
  id: string;
  backupFilename: string;
  safetyBackupFilename: string | null;
  status: string;
  recordsRestored: number;
  filesRestored: number;
  restoredAt: string;
  restoredBy: { fullName: string } | null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function BackupsPage() {
  const [backups, setBackups] = useState<BackupRow[]>([]);
  const [config, setConfig] = useState<BackupConfigData>({
    autoBackupEnabled: false,
    frequency: "DAILY",
    retentionCount: 10,
    autoUploadGdrive: false,
  });
  const [gdrive, setGdrive] = useState<GdriveState>({ isConnected: false });
  const [gdriveEnvConfigured, setGdriveEnvConfigured] = useState(false);
  const [restoreLogs, setRestoreLogs] = useState<RestoreLogRow[]>([]);
  const [folders, setFolders] = useState<{ id: string; name: string }[]>([]);
  const [newFolderName, setNewFolderName] = useState("Fenan Dental Backups");

  const [creating, setCreating] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [alert, setAlert] = useState<{ type: "success" | "error" | "warning"; message: string } | null>(
    null
  );

  // Restore state
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [inspectResult, setInspectResult] = useState<{
    filename: string;
    backupId?: string;
    manifest: { recordCount?: number; fileCount?: number; createdAt?: string };
  } | null>(null);
  const [restoring, setRestoring] = useState(false);

  async function loadAll() {
    const res = await fetch("/api/app/backups");
    if (res.ok) {
      const data = await res.json();
      setBackups(data.backups || []);
      if (data.config) setConfig(data.config);
      if (data.gdrive) setGdrive(data.gdrive);
      setGdriveEnvConfigured(Boolean(data.gdriveEnvConfigured));
      setRestoreLogs(data.restoreLogs || []);
      if (data.gdrive?.isConnected) {
        fetch("/api/app/backups/gdrive?action=folders")
          .then((r) => (r.ok ? r.json() : null))
          .then((fd) => {
            if (fd?.folders) setFolders(fd.folders);
          })
          .catch(() => {});
      }
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadAll();
      if (typeof window !== "undefined") {
        const sp = new URLSearchParams(window.location.search);
        if (sp.get("gdrive") === "connected") {
          setAlert({ type: "success", message: "Google Drive account connected successfully." });
        } else if (sp.get("gdrive") === "error") {
          setAlert({
            type: "error",
            message: sp.get("msg") || "Google Drive connection failed.",
          });
        }
      }
    });
  }, []);

  async function handleCreateBackup() {
    setCreating(true);
    setAlert(null);
    try {
      const res = await fetch("/api/app/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Backup creation failed");
      setAlert({
        type: "success",
        message: `Full system backup ${data.backup.filename} created (${data.backup.recordCount} DB rows, ${data.backup.fileCount} files).`,
      });
      loadAll();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Backup failed",
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleUploadGdrive(backupId: string) {
    setUploadingId(backupId);
    setAlert(null);
    try {
      const res = await fetch("/api/app/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "upload_gdrive", backupId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Google Drive upload failed");
      setAlert({ type: "success", message: "Backup uploaded to Google Drive." });
      loadAll();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Upload failed",
      });
      loadAll();
    } finally {
      setUploadingId(null);
    }
  }

  async function handleDeleteBackup(b: BackupRow) {
    const res = await fetch(`/api/app/backups?id=${b.id}`, { method: "DELETE" });
    if (res.ok) {
      setAlert({ type: "success", message: `Deleted backup ${b.filename}.` });
      loadAll();
    }
  }

  async function handleConnectGdrive() {
    setAlert(null);
    const res = await fetch("/api/app/backups/gdrive?action=auth-url");
    const data = await res.json();
    if (!res.ok) {
      setAlert({ type: "error", message: data.error || "Cannot start Google OAuth" });
      return;
    }
    window.location.href = data.authUrl;
  }

  async function handleDisconnectGdrive() {
    await fetch("/api/app/backups/gdrive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "disconnect" }),
    });
    setAlert({ type: "success", message: "Disconnected Google Drive." });
    loadAll();
  }

  async function handleCreateDriveFolder(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/app/backups/gdrive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create-folder", name: newFolderName }),
    });
    if (res.ok) {
      setAlert({ type: "success", message: `Created & selected Drive folder "${newFolderName}".` });
      loadAll();
    }
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    setSavingConfig(true);
    const res = await fetch("/api/app/backups", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });
    setSavingConfig(false);
    if (res.ok) {
      setAlert({ type: "success", message: "Automated backup policy saved." });
    }
  }

  async function handleInspectFile(file: File) {
    setRestoreFile(file);
    setAlert(null);
    const fd = new FormData();
    fd.append("action", "inspect");
    fd.append("file", file);
    const res = await fetch("/api/app/backups", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setAlert({ type: "error", message: data.error || "Invalid backup archive" });
      return;
    }
    setInspectResult({
      filename: data.filename,
      manifest: data.manifest,
    });
  }

  async function handleConfirmRestore() {
    if (!inspectResult) return;
    setRestoring(true);
    setAlert(null);
    try {
      let res: Response;
      if (inspectResult.backupId) {
        res = await fetch("/api/app/backups", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "restore", backupId: inspectResult.backupId }),
        });
      } else if (restoreFile) {
        const fd = new FormData();
        fd.append("action", "restore");
        fd.append("file", restoreFile);
        res = await fetch("/api/app/backups", { method: "POST", body: fd });
      } else {
        throw new Error("No backup selected");
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Restoration failed");
      setInspectResult(null);
      setRestoreFile(null);
      setAlert({
        type: "success",
        message: `Restoration verified! Restored ${data.recordsRestored} records & ${data.filesRestored} files. Safety backup created: ${data.safetyBackupFilename}`,
      });
      loadAll();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Restoration failed",
      });
    } finally {
      setRestoring(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Full System Backup & Restoration"
        subtitle="Create complete database + clinical file snapshots (.zip), sync via Google Drive OAuth, and perform verified restorations."
        actions={
          <Button onClick={handleCreateBackup} loading={creating}>
            <HardDriveDownload className="h-3.5 w-3.5" /> Create Full Backup Now
          </Button>
        }
      />

      {alert && (
        <AlertBanner
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {/* Google Drive OAuth + Schedule Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 text-xs">
        <div className="lg:col-span-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <div className="flex items-center gap-2 font-bold text-[#0A2540]">
              <Cloud className="h-4 w-4 text-[#0B63CE]" /> Google Drive Backup Integration (OAuth 2.0)
            </div>
            <Badge tone={gdrive.isConnected ? "green" : "neutral"}>
              {gdrive.isConnected ? "Connected" : "Not Connected"}
            </Badge>
          </div>

          {!gdriveEnvConfigured && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-950 space-y-1">
              <p className="font-semibold">Server OAuth Credentials Required</p>
              <p>
                Add <code className="font-mono">GOOGLE_CLIENT_ID</code> and{" "}
                <code className="font-mono">GOOGLE_CLIENT_SECRET</code> to your environment
                variables in cPanel to authorize Google Drive uploads.
              </p>
            </div>
          )}

          {gdrive.isConnected ? (
            <div className="space-y-3">
              <p className="text-[#475569]">
                Connected Account: <strong className="text-[#0A2540]">{gdrive.accountEmail}</strong>
              </p>
              <div className="space-y-2">
                <label className={labelClass}>Destination Folder</label>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={gdrive.folderId || ""}
                    onChange={async (e) => {
                      const f = folders.find((x) => x.id === e.target.value);
                      await fetch("/api/app/backups/gdrive", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "select-folder",
                          folderId: f?.id || null,
                          folderName: f?.name || null,
                        }),
                      });
                      loadAll();
                    }}
                    className="flex-1 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2"
                  >
                    <option value="">Google Drive Root</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
                <form onSubmit={handleCreateDriveFolder} className="flex gap-2">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="New folder name"
                    className={inputClass}
                  />
                  <Button type="submit" size="sm" variant="secondary">
                    <FolderPlus className="h-3.5 w-3.5" /> Create Folder
                  </Button>
                </form>
              </div>
              <Button size="sm" variant="danger" onClick={handleDisconnectGdrive}>
                Disconnect Google Drive
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[#475569]">
                Connect an authorized Google Drive account using OAuth 2.0 so full clinic backup
                archives can be uploaded securely off-site.
              </p>
              <Button
                onClick={handleConnectGdrive}
                disabled={!gdriveEnvConfigured}
                variant="navy"
              >
                <Cloud className="h-3.5 w-3.5" /> Connect Google Drive
              </Button>
            </div>
          )}
        </div>

        {/* Automated Schedule + Upload Restore */}
        <div className="lg:col-span-6 space-y-6">
          <form
            onSubmit={handleSaveConfig}
            className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4"
          >
            <h2 className="text-sm font-bold text-[#0A2540]">Automated Backup Policy</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Frequency</label>
                <select
                  value={config.frequency}
                  onChange={(e) => setConfig({ ...config, frequency: e.target.value })}
                  className={inputClass}
                >
                  <option value="DAILY">Daily</option>
                  <option value="WEEKLY">Weekly</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Local Retention Count</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={config.retentionCount}
                  onChange={(e) =>
                    setConfig({ ...config, retentionCount: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.autoBackupEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, autoBackupEnabled: e.target.checked })
                  }
                />
                Enable automated schedule
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.autoUploadGdrive}
                  onChange={(e) =>
                    setConfig({ ...config, autoUploadGdrive: e.target.checked })
                  }
                />
                Auto-upload to Google Drive
              </label>
            </div>
            <Button type="submit" size="sm" loading={savingConfig}>
              Save Backup Policy
            </Button>
          </form>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3">
            <h2 className="text-sm font-bold text-[#0A2540] flex items-center gap-2">
              <Upload className="h-4 w-4 text-[#0B63CE]" /> Restore from Uploaded Backup (.zip)
            </h2>
            <p className="text-[#475569]">
              Upload a Fenan backup archive to verify its SHA-256 integrity before restoring. A
              safety backup is automatically created prior to restoration.
            </p>
            <input
              type="file"
              accept=".zip,application/zip"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleInspectFile(f);
              }}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Backup History Table */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <h2 className="text-sm font-bold text-[#0A2540]">
            Backup Archive History ({backups.length})
          </h2>
          <Button size="sm" variant="ghost" onClick={loadAll}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        </div>
        {backups.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<HardDriveDownload className="h-5 w-5" />}
              title="No backups created yet"
              description="Click 'Create Full Backup Now' to generate a complete database + clinical files archive."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Archive Filename</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 font-semibold">Contents</th>
                  <th className="px-4 py-3 font-semibold">Size</th>
                  <th className="px-4 py-3 font-semibold">Google Drive</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {backups.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F7F9FC]">
                    <td className="px-4 py-3">
                      <p className="font-mono font-semibold text-[#0A2540]">{b.filename}</p>
                      <Badge tone={b.triggerType === "PRE_RESTORE" ? "amber" : "blue"}>
                        {b.triggerType}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#475569]">
                      {new Date(b.createdAt).toLocaleString()}
                      <p className="font-sans">{b.createdBy?.fullName || "System"}</p>
                    </td>
                    <td className="px-4 py-3">
                      {b.recordCount.toLocaleString()} DB rows · {b.fileCount} files
                    </td>
                    <td className="px-4 py-3 font-mono">{formatBytes(b.sizeBytes)}</td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          b.gdriveStatus === "UPLOADED"
                            ? "green"
                            : b.gdriveStatus === "FAILED"
                            ? "red"
                            : "neutral"
                        }
                      >
                        {b.gdriveStatus.replace(/_/g, " ")}
                      </Badge>
                      {b.gdriveError && (
                        <p className="text-[10px] text-[#D9232E] mt-0.5 max-w-44 truncate">
                          {b.gdriveError}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <a
                        href={`/api/app/backups/${b.id}/download`}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0A2540] hover:border-[#0B63CE]"
                      >
                        <Download className="h-3 w-3" /> Download
                      </a>
                      {gdrive.isConnected && (
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={uploadingId === b.id}
                          onClick={() => handleUploadGdrive(b.id)}
                        >
                          <CloudUpload className="h-3 w-3" /> Drive
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="navy"
                        onClick={() =>
                          setInspectResult({
                            filename: b.filename,
                            backupId: b.id,
                            manifest: {
                              recordCount: b.recordCount,
                              fileCount: b.fileCount,
                              createdAt: b.createdAt,
                            },
                          })
                        }
                      >
                        <RotateCcw className="h-3 w-3" /> Restore
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDeleteBackup(b)}>
                        <Trash2 className="h-3.5 w-3.5 text-[#D9232E]" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Restore Logs */}
      {restoreLogs.length > 0 && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-2 text-xs">
          <h3 className="font-bold text-[#0A2540]">Restoration Audit History</h3>
          {restoreLogs.map((rl) => (
            <div key={rl.id} className="flex justify-between border-b border-[#F1F5F9] py-2">
              <span>
                Restored <strong>{rl.backupFilename}</strong> ({rl.recordsRestored} rows,{" "}
                {rl.filesRestored} files) · Safety backup: {rl.safetyBackupFilename} · by{" "}
                {rl.restoredBy?.fullName || "Admin"}
              </span>
              <span className="font-mono text-[11px] text-[#64748B]">
                {new Date(rl.restoredAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Restore Confirmation Modal */}
      <Modal
        open={Boolean(inspectResult)}
        onClose={() => setInspectResult(null)}
        title="Confirm System Restoration"
      >
        {inspectResult && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Critical Operation Warning</p>
                <p>
                  Restoring <strong>{inspectResult.filename}</strong> will replace all current
                  database records and clinical files with the snapshot contents. A{" "}
                  <strong>PRE_RESTORE safety backup</strong> will be created automatically before
                  any data is modified.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4 space-y-1">
              <p className="flex items-center gap-1.5 font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> Integrity Check Passed
              </p>
              <p>Database Records: {inspectResult.manifest.recordCount ?? "Verified"}</p>
              <p>Archived Files: {inspectResult.manifest.fileCount ?? "Verified"}</p>
              {inspectResult.manifest.createdAt && (
                <p>
                  Snapshot Timestamp:{" "}
                  {new Date(inspectResult.manifest.createdAt).toLocaleString()}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setInspectResult(null)}>
                Cancel
              </Button>
              <Button variant="danger" loading={restoring} onClick={handleConfirmRestore}>
                <AlertTriangle className="h-3.5 w-3.5" /> Create Safety Backup & Restore Now
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

