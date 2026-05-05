import React from "react";
import { Loader2, AlertTriangle, Cloud, HardDrive, LogOut } from "lucide-react";
import Modal from "../ui/Modal";

export type ModalType = "SYNC" | "RESET" | "LOGOUT" | null;

interface ActionModalProps {
  isOpen: boolean;
  type: ModalType;
  title: string;
  description: string;
  actionLabel: string;
  isDestructive?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ActionModal({
  isOpen,
  type,
  title,
  description,
  actionLabel,
  isDestructive = false,
  isLoading = false,
  onConfirm,
  onCancel
}: ActionModalProps) {
  const IconMap = {
    SYNC: Cloud,
    RESET: HardDrive,
    LOGOUT: LogOut
  };

  const Icon = type ? IconMap[type] : AlertTriangle;

  const footer = (
    <div className="flex gap-4 w-full mt-4">
      <button
        onClick={onCancel}
        disabled={isLoading}
        className="flex-1 apple-button apple-button-secondary !py-4 disabled:opacity-50"
      >
        Cancel
      </button>
      <button
        onClick={onConfirm}
        disabled={isLoading}
        className={`flex-1 apple-button !py-4 flex items-center justify-center gap-2 ${isDestructive ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-primary text-primary-foreground hover:opacity-90'} disabled:opacity-50`}
      >
        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : actionLabel}
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      description={description}
      icon={<Icon className="w-8 h-8 sm:w-10 sm:h-10" />}
      iconClassName={isDestructive ? 'bg-red-500/10 border-red-500/20 text-red-500' : 'bg-primary/5 border-primary/10 text-primary'}
      footer={footer}
      maxWidth="md"
      preventOutsideClick={isLoading}
    />
  );
}
