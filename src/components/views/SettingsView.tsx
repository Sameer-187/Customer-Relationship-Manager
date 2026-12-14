import React, { useState } from 'react';
import { Check, RotateCcw, Shield, UserCheck } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { INDUSTRY_LIST } from '../../data/industries';
import { IndustryBadge } from '../ui/IndustryBadge';

export const SettingsView: React.FC = () => {
  const { userProfile, updateUserProfile, industries, toggleIndustryWorkflow, resetDemoData } =
    useCrmStore();

  const [savedToast, setSavedToast] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">Settings</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Configure user profile details, Indian Rupee (INR) defaults, and industry workflows.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetDemoData();
            setSavedToast(true);
            setTimeout(() => setSavedToast(false), 2200);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#64748B]" />
          Reset Demo Data
        </button>
      </div>

      {savedToast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          <Check className="h-4 w-4" />
          Settings saved.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-5"
        >
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
            <UserCheck className="h-4 w-4 text-[#2563EB]" />
            <h2 className="text-sm font-semibold text-[#0F172A]">User Profile &amp; Currency</h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#0F172A]">Full Name</label>
            <input
              type="text"
              value={userProfile.name}
              onChange={(e) => updateUserProfile({ name: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#0F172A]">Role</label>
            <input
              type="text"
              value={userProfile.role}
              onChange={(e) => updateUserProfile({ role: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#0F172A]">Email</label>
            <input
              type="email"
              value={userProfile.email}
              onChange={(e) => updateUserProfile({ email: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Currency</label>
              <input
                type="text"
                readOnly
                value="INR (₹) — Indian Rupee"
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Region</label>
              <input
                type="text"
                value={userProfile.region}
                onChange={(e) => updateUserProfile({ region: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs">
            <span className="font-medium text-[#0F172A]">Daily Summary Digest</span>
            <input
              type="checkbox"
              checked={userProfile.emailDigest}
              onChange={(e) => updateUserProfile({ emailDigest: e.target.checked })}
              className="h-4 w-4 accent-[#2563EB]"
            />
          </label>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#172554] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E3A8A]"
          >
            Save Profile Settings
          </button>
        </form>

        <section className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#2563EB]" />
              <h2 className="text-sm font-semibold text-[#0F172A]">Industry Workflows</h2>
            </div>
            <span className="text-xs text-[#64748B]">7 Industries</span>
          </div>

          <div className="space-y-3">
            {INDUSTRY_LIST.map((ind) => {
              const cfg = industries[ind.id];
              return (
                <div key={ind.id} className="rounded-lg border border-[#E2E8F0] p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <IndustryBadge industry={ind.id} />
                    <span className="text-[11px] text-[#64748B]">
                      {cfg.customFields.length} custom fields • {cfg.pipelineStages.length} stages
                    </span>
                  </div>
                  <div className="space-y-2">
                    {cfg.workflows.map((wf) => (
                      <div key={wf.id} className="flex items-center justify-between text-xs">
                        <span className="text-[#0F172A]">{wf.name}</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={wf.enabled}
                          onClick={() => toggleIndustryWorkflow(ind.id, wf.id)}
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                            wf.enabled ? 'bg-[#2563EB]' : 'bg-[#CBD5E1]'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                              wf.enabled ? 'translate-x-4.5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
