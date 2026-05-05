import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  iconClassName?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl";
  preventOutsideClick?: boolean;
}

export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  icon,
  iconClassName = "bg-primary/5 border-primary/10 text-primary",
  children,
  footer,
  maxWidth = "lg",
  preventOutsideClick = false,
}: ModalProps) {
  const maxWidthClass = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
  }[maxWidth];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={!preventOutsideClick ? onClose : undefined}
            className="absolute inset-0 bg-background/80 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className={`relative bg-card border border-border shadow-2xl rounded-[3rem] p-10 sm:p-12 w-full ${maxWidthClass} z-10 flex flex-col`}
          >
            <button
              onClick={onClose}
              className="absolute top-6 right-6 sm:top-8 sm:right-8 p-2 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-full transition-all"
            >
              <X className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            <div className={`mb-8 ${!children ? "text-center flex flex-col items-center" : ""}`}>
              {icon && (
                <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center mb-6 border ${iconClassName} ${!children ? "mx-auto" : ""}`}>
                  {icon}
                </div>
              )}
              <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight">{title}</h3>
              {description && (
                <p className="text-muted-foreground mt-2 font-medium text-sm sm:text-base leading-relaxed">
                  {description}
                </p>
              )}
            </div>

            {children && <div className="mb-8 flex-1">{children}</div>}

            {footer && <div className="mt-auto w-full">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
