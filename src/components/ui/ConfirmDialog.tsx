import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  tone = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onCancel} title={title} size="sm">
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            tone === 'danger'
              ? 'bg-[#FCEAEA] text-[#A2332F]'
              : 'bg-[#E7EFE4] text-[#1E462F]'
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className="text-sm leading-relaxed text-[#555E55]">{description}</p>
      </div>
      <div className="mt-6 flex justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-[#DFDCD1] bg-white px-4 py-2 text-sm font-medium text-[#3B443C] transition hover:bg-[#F4F2EC]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition ${
            tone === 'danger'
              ? 'bg-[#A2332F] hover:bg-[#892824]'
              : 'bg-[#1E462F] hover:bg-[#173725]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
