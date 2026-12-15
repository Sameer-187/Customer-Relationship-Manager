import React, { useState } from 'react';
import { Check, Database, LogOut, RotateCcw } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';

export const SettingsView: React.FC = () => {
  const {
    isSupabaseReady,
    session,
    userProfile,
    updateUserProfile,
    saveUserProfile,
    loadStarterData,
    resetDemoData,
    signOut,
    setActiveSection,
    customers,
    isSyncing,
  } = useCrmStore();
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveUserProfile();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Settings</h1>
          <p className="mt-1 text-sm text-[#415A77]">
            Manage your authenticated profile, currency defaults, and Supabase PostgreSQL data.
          </p>
        </div>

        {session && (
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[#1B263B] bg-[#0D1B2A] px-3.5 py-2 text-xs font-semibold text-[#F4F1DE] hover:bg-[#1B263B] sm:self-auto"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </button>
        )}
      </div>

      {savedToast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#778D7A] bg-[#778D7A]/20 px-4 py-2.5 text-xs font-semibold text-[#0D1B2A]"
        >
          <Check className="h-4 w-4 text-[#415A77]" aria-hidden="true" />
          {isSupabaseReady ? 'Profile saved to PostgreSQL.' : 'Profile saved locally.'}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="crm-panel space-y-4 rounded-2xl p-6 lg:col-span-7"
        >
          <h2 className="border-b border-[#D4C4A8] pb-3 text-sm font-bold text-[#0D1B2A]">
            Profile &amp; Regional Defaults
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Full Name</label>
              <input
                type="text"
                value={userProfile.name}
                onChange={(e) => updateUserProfile({ name: e.target.value })}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Role</label>
              <input
                type="text"
                value={userProfile.role}
                onChange={(e) => updateUserProfile({ role: e.target.value })}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Email</label>
              <input
                type="email"
                value={userProfile.email}
                onChange={(e) => updateUserProfile({ email: e.target.value })}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Region</label>
              <input
                type="text"
                value={userProfile.region}
                onChange={(e) => updateUserProfile({ region: e.target.value })}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Currency</label>
              <input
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

        <section className="crm-beige-card space-y-4 rounded-2xl p-6 lg:col-span-5">
          <h2 className="border-b border-[#415A77]/25 pb-3 text-sm font-bold text-[#0D1B2A]">
            Workspace Management
          </h2>

          <div className="rounded-xl border border-[#D4C4A8] bg-[#FAF8EE] p-4">
            <h3 className="text-xs font-bold text-[#0D1B2A]">Manage Industries</h3>
            <p className="mt-1 text-xs text-[#415A77]">
              Add new industries, edit icons or colours, and configure sector workflow rules.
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
            <h3 className="text-xs font-bold text-[#0D1B2A]">PostgreSQL Starter Records</h3>
            <p className="mt-1 text-xs text-[#415A77]">
              Insert starter INR customers, leads, deals, projects, tasks, and activities into your
              Supabase database or reset existing records.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {customers.length === 0 && (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => void loadStarterData()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#415A77] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B263B] disabled:opacity-60"
                >
                  <Database className="h-3.5 w-3.5" aria-hidden="true" />
                  Load Starter Data
                </button>
              )}
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void resetDemoData()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B263B] px-3 py-1.5 text-xs font-semibold text-[#F4F1DE] hover:bg-[#0D1B2A] disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset &amp; Seed DB
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
