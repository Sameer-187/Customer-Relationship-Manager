import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Database,
  Download,
  Info,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { parseAndValidateCrmBackup } from '../../lib/crmIndexedDb';
import { CrmBackupPayload, CrmBackupSummary } from '../../types/crm';
import { ROLE_LABELS } from '../../utils/permissions';
import { ModalDialog } from '../ui/ModalDialog';

export const SettingsView: React.FC = () => {
  const {
    userProfile,
    permissions,
    employees,
    activeEmployeeId,
    switchActiveUser,
    updateUserProfile,
    saveUserProfile,
    exportBackupPayload,
    restoreFromBackupPayload,
    resetDemoData,
    setActiveSection,
    isSyncing,
  } = useCrmStore();

  const [savedToast, setSavedToast] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [pendingRestore, setPendingRestore] = useState<{
    fileName: string;
    payload: CrmBackupPayload;
    summary: CrmBackupSummary;
  } | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveUserProfile();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  const handleExportBackup = async () => {
    setBackupError(null);
    const payload = await exportBackupPayload();
    if (!payload) return;

    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crm-indexeddb-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setBackupError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseAndValidateCrmBackup(text);
      if (!parsed.ok) {
        setBackupError(parsed.error);
        return;
      }
      setPendingRestore({
        fileName: file.name,
        payload: parsed.payload,
        summary: parsed.summary,
      });
    } catch {
      setBackupError('Unable to read the selected backup file.');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    const ok = await restoreFromBackupPayload(pendingRestore.payload);
    if (ok) {
      setPendingRestore(null);
    }
  };

  const activeEmployees = employees.filter((e) => e.status === 'Active');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Settings</h1>
        <p className="mt-1 text-sm text-[#415A77]">
          Manage your local profile, browser IndexedDB storage, and full JSON backup &amp; restore.
        </p>
      </div>

      {savedToast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#778D7A] bg-[#778D7A]/20 px-4 py-2.5 text-xs font-semibold text-[#0D1B2A]"
        >
          <Check className="h-4 w-4 text-[#415A77]" aria-hidden="true" />
          Profile saved to IndexedDB.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <form onSubmit={handleSave} className="crm-panel space-y-4 rounded-2xl p-6">
            <h2 className="border-b border-[#D4C4A8] pb-3 text-sm font-bold text-[#0D1B2A]">
              Profile &amp; Regional Defaults
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="settings-name" className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                  Full Name
                </label>
                <input
                  id="settings-name"
                  type="text"
                  value={userProfile.name}
                  onChange={(e) => updateUserProfile({ name: e.target.value })}
                  className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="settings-role" className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                  Current Local Role
                </label>
                <input
                  id="settings-role"
                  type="text"
                  readOnly
                  value={ROLE_LABELS[userProfile.role]}
                  className="w-full cursor-not-allowed rounded-xl border border-[#D4C4A8] bg-[#EDE6D3] px-3 py-2 text-sm font-bold text-[#0D1B2A]"
                />
              </div>

              <div>
                <label htmlFor="settings-email" className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                  Email
                </label>
                <input
                  id="settings-email"
                  type="email"
                  readOnly
                  value={userProfile.email}
                  className="w-full cursor-not-allowed rounded-xl border border-[#D4C4A8] bg-[#EDE6D3] px-3 py-2 text-sm text-[#415A77]"
                />
              </div>

              <div>
                <label htmlFor="settings-region" className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                  Region
                </label>
                <input
                  id="settings-region"
                  type="text"
                  value={userProfile.region}
                  onChange={(e) => updateUserProfile({ region: e.target.value })}
                  className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="settings-currency" className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                  Currency
                </label>
                <input
                  id="settings-currency"
                  type="text"
                  readOnly
                  value="INR (₹) — Indian Rupee"
                  className="w-full rounded-xl border border-[#D4C4A8] bg-[#EDE6D3] px-3 py-2 text-xs font-bold text-[#0D1B2A]"
                />
              </div>
            </div>

            <label className="flex items-center justify-between rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-[#0D1B2A]">Daily Summary Digest</span>
              <input
                type="checkbox"
                checked={userProfile.emailDigest}
                onChange={(e) => updateUserProfile({ emailDigest: e.target.checked })}
                className="h-4 w-4 accent-[#415A77]"
              />
            </label>

            <div className="pt-1">
              <button
                type="submit"
                disabled={isSyncing}
                className="rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B] disabled:opacity-60"
              >
                Save Changes
              </button>
            </div>
          </form>

          {/* Local User Switcher (Browser Convenience Only) */}
          <section className="crm-panel space-y-3 rounded-2xl p-6">
            <h2 className="border-b border-[#D4C4A8] pb-3 text-sm font-bold text-[#0D1B2A]">
              Switch Active Local User
            </h2>
            <div className="flex items-start gap-2.5 rounded-xl border border-[#D4C4A8] bg-[#EDE6D3]/60 p-3 text-xs text-[#1B263B]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#415A77]" aria-hidden="true" />
              <span>
                Browser-based roles are stored locally in IndexedDB for workflow convenience only and
                are <strong>not</strong> secure authentication. Anyone with access to this browser
                can switch profiles or inspect local data.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="local-user-switcher" className="text-xs font-semibold text-[#0D1B2A]">
                Active Profile:
              </label>
              <select
                id="local-user-switcher"
                value={activeEmployeeId}
                onChange={(e) => void switchActiveUser(e.target.value)}
                className="min-w-[240px] flex-1 rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-xs font-semibold text-[#0D1B2A]"
              >
                {activeEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} — {ROLE_LABELS[emp.role]} ({emp.email})
                  </option>
                ))}
              </select>
            </div>
          </section>
        </div>

        {/* Right Column: Backup & Restore + Admin Workspace Controls */}
        <div className="space-y-6 lg:col-span-5">
          <section className="crm-panel space-y-4 rounded-2xl p-6">
            <div className="border-b border-[#D4C4A8] pb-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#0D1B2A]">
                <Database className="h-4 w-4 text-[#415A77]" aria-hidden="true" />
                Backup &amp; Restore (IndexedDB)
              </h2>
              <p className="mt-1 text-xs text-[#415A77]">
                Download a complete JSON snapshot of your local CRM or restore from a previously
                saved backup file.
              </p>
            </div>

            {backupError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#1B263B] bg-[#1B263B] px-3.5 py-2.5 text-xs text-[#F4F1DE]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D4C4A8]" aria-hidden="true" />
                <span>{backupError}</span>
              </div>
            )}

            <div className="space-y-3">
              <div className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-4">
                <h3 className="text-xs font-bold text-[#0D1B2A]">Export Full CRM Backup</h3>
                <p className="mt-1 text-[11px] text-[#415A77]">
                  Includes industries, customers, leads, deals, projects, tasks, activities, local
                  users, roles, and settings.
                </p>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => void handleExportBackup()}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#415A77] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1B263B] disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Export Backup (.json)
                </button>
              </div>

              <div className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-4">
                <h3 className="text-xs font-bold text-[#0D1B2A]">Restore From Backup File</h3>
                <p className="mt-1 text-[11px] text-[#415A77]">
                  Validates JSON structure before replacing local IndexedDB records.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => void handleBackupFileSelected(e)}
                  className="sr-only"
                />
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-[#D4C4A8] bg-[#FAF8EE] px-3.5 py-2 text-xs font-semibold text-[#0D1B2A] hover:border-[#415A77] disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5 text-[#415A77]" aria-hidden="true" />
                  Import &amp; Restore (.json)
                </button>
              </div>
            </div>
          </section>

          {permissions.canAccessAdminSettings && (
            <section className="crm-beige-card space-y-4 rounded-2xl p-6">
              <h2 className="border-b border-[#415A77]/25 pb-3 text-sm font-bold text-[#0D1B2A]">
                Admin Workspace Controls
              </h2>

              <div className="rounded-xl border border-[#D4C4A8] bg-[#FAF8EE] p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#0D1B2A]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#415A77]" aria-hidden="true" />
                  Local User &amp; Role Management
                </h3>
                <p className="mt-1 text-xs text-[#415A77]">
                  Add local team members and assign Admin, Manager, or Employee roles.
                </p>
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setActiveSection('user-management')}
                    className="text-xs font-bold text-[#415A77] hover:text-[#0D1B2A] hover:underline"
                  >
                    Open User Management →
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[#D4C4A8] bg-[#FAF8EE] p-4">
                <h3 className="text-xs font-bold text-[#0D1B2A]">Manage Industries</h3>
                <p className="mt-1 text-xs text-[#415A77]">
                  Add new industries, edit pipeline stages, icons, or colours, and assign customers.
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveSection('manage-industries')}
                    className="text-xs font-bold text-[#415A77] hover:text-[#0D1B2A] hover:underline"
                  >
                    Manage Industries →
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('workspaces')}
                    className="text-xs font-semibold text-[#1B263B] hover:underline"
                  >
                    Open Workspaces →
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[#D4C4A8] bg-[#FAF8EE] p-4">
                <h3 className="text-xs font-bold text-[#0D1B2A]">Reset Local IndexedDB</h3>
                <p className="mt-1 text-xs text-[#415A77]">
                  Restore the starter sample CRM dataset in browser IndexedDB.
                </p>
                <div className="mt-3">
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() => setResetConfirmOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B263B] px-3 py-1.5 text-xs font-semibold text-[#F4F1DE] hover:bg-[#0D1B2A] disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset Sample Data
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Confirm Backup Restore Modal */}
      <ModalDialog
        open={Boolean(pendingRestore)}
        onClose={() => setPendingRestore(null)}
        title="Confirm Backup Restore"
        subtitle="Review validated backup contents before replacing local IndexedDB data"
        maxWidthClass="max-w-md"
      >
        {pendingRestore && (
          <div className="space-y-4 text-xs text-[#1B263B]">
            <div className="rounded-xl border border-[#D4C4A8] bg-[#EDE6D3]/60 p-3.5">
              <div>
                <strong>File:</strong> {pendingRestore.fileName}
              </div>
              <div className="mt-1">
                <strong>Exported:</strong> {pendingRestore.summary.exportedAt.slice(0, 19).replace('T', ' ')}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-3.5">
              <div>Industries: <strong>{pendingRestore.summary.counts.industries}</strong></div>
              <div>Customers: <strong>{pendingRestore.summary.counts.customers}</strong></div>
              <div>Leads: <strong>{pendingRestore.summary.counts.leads}</strong></div>
              <div>Deals: <strong>{pendingRestore.summary.counts.deals}</strong></div>
              <div>Projects: <strong>{pendingRestore.summary.counts.projects}</strong></div>
              <div>Tasks: <strong>{pendingRestore.summary.counts.tasks}</strong></div>
              <div>Activities: <strong>{pendingRestore.summary.counts.activities}</strong></div>
              <div>Users: <strong>{pendingRestore.summary.counts.employees}</strong></div>
            </div>

            <p className="text-[11px] font-medium text-[#415A77]">
              Restoring will replace all current records in your browser&apos;s IndexedDB with the
              contents of this backup file.
            </p>

            <div className="flex justify-end gap-2 border-t border-[#D4C4A8] pt-3">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-4 py-2 text-xs font-semibold text-[#1B263B]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void handleConfirmRestore()}
                className="rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B] disabled:opacity-60"
              >
                Restore Backup
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Confirm Reset Sample Data Modal */}
      <ModalDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset Local Sample Data"
        subtitle="Please confirm resetting browser IndexedDB storage"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-xs text-[#1B263B]">
          <p>
            This will replace your current local CRM records in IndexedDB with the starter sample
            dataset. Consider exporting a JSON backup first.
          </p>
          <div className="flex justify-end gap-2 border-t border-[#D4C4A8] pt-3">
            <button
              type="button"
              onClick={() => setResetConfirmOpen(false)}
              className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-4 py-2 text-xs font-semibold text-[#1B263B]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                void resetDemoData();
                setResetConfirmOpen(false);
              }}
              className="rounded-xl bg-[#0D1B2A] px-4 py-2 text-xs font-semibold text-[#F4F1DE] hover:bg-[#1B263B]"
            >
              Reset Sample Data
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
};
