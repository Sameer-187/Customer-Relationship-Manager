import React from 'react';
import { BookOpen, Info, Keyboard, Layers } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { ModalDialog } from '../ui/ModalDialog';

export const HelpModal: React.FC = () => {
  const { helpOpen, setHelpOpen } = useCrmStore();

  return (
    <ModalDialog
      open={helpOpen}
      onClose={() => setHelpOpen(false)}
      title="Help & Prototype Guide"
      subtitle="Customer Relationship Manager — Multi-Industry Workspace Overview"
    >
      <div className="space-y-4 text-sm text-[#0F172A]">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <div className="flex items-center gap-2 font-semibold text-[#172554]">
            <Layers className="h-4 w-4 text-[#2563EB]" />
            Multi-Industry Workspace Switching
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
            Use the <strong>Industry Workspace Selector</strong> in the top bar to filter Customers,
            Leads, Pipeline Stages, Projects, and Tasks by any of the 7 supported industries, or select{' '}
            <strong>All Industries</strong> to view the full workspace.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-[#E2E8F0] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
              <Keyboard className="h-4 w-4 text-[#2563EB]" />
              Keyboard Shortcuts
            </div>
            <ul className="mt-2 space-y-1.5 text-xs text-[#64748B]">
              <li className="flex justify-between">
                <span>Global Search</span>
                <kbd className="rounded border border-[#E2E8F0] px-1.5 py-0.5 text-[11px]">Ctrl / ⌘ K</kbd>
              </li>
              <li className="flex justify-between">
                <span>Close Dialog</span>
                <kbd className="rounded border border-[#E2E8F0] px-1.5 py-0.5 text-[11px]">Esc</kbd>
              </li>
            </ul>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
              <Info className="h-4 w-4 text-[#2563EB]" />
              Prototype Storage
            </div>
            <p className="mt-2 text-xs text-[#64748B]">
              This prototype stores demonstration records locally in your browser (INR currency). Use
              Settings to reset demo data anytime.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
          <span className="flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5" />
            Customer Relationship Manager Prototype
          </span>
          <button
            type="button"
            autoFocus
            onClick={() => setHelpOpen(false)}
            className="rounded-lg bg-[#172554] px-3.5 py-1.5 font-medium text-white hover:bg-[#1E3A8A]"
          >
            Got it
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
