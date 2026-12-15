import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface SlideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

export const SlideDrawer: React.FC<SlideDrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  headerRight,
  children,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    let cleanupPointer: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupPointer = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupPointer?.();
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="ms-auto me-0 my-0 h-dvh max-h-dvh w-full max-w-2xl rounded-l-2xl border-s border-[#D4C4A8] bg-[#FAF8EE] p-0 text-[#0D1B2A] shadow-[0_24px_60px_rgba(13,27,42,0.3)]"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#1B263B] bg-[#0D1B2A] px-6 py-4 text-[#F4F1DE]">
        <div className="min-w-0">
          <h1 id={titleId} className="truncate text-base font-semibold text-white">
            {title}
          </h1>
          {subtitle && <p className="mt-0.5 truncate text-xs text-[#D4C4A8]">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {headerRight}
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close detail panel"
            className="rounded-lg p-1.5 text-[#D4C4A8] transition-colors hover:bg-[#1B263B] hover:text-white focus-visible:outline-2 focus-visible:outline-[#D4C4A8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
    </dialog>
  );
};
