"use client";

import { useState } from "react";
import { Clock, ShieldAlert, KeyRound, Save, Loader2, Info, Cloud, HardDrive, Database, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ActionModal, { ModalType } from "./ActionModal";
import Modal from "../ui/Modal";

interface ConfigPanelProps {
  isMaintenance: boolean;
  setIsMaintenance: (val: boolean) => void;
}

export default function ConfigPanel({ isMaintenance, setIsMaintenance }: ConfigPanelProps) {
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  
  const [modalState, setModalState] = useState<{isOpen: boolean; type: ModalType}>({ isOpen: false, type: null });
  const [isProcessing, setIsProcessing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [importKey, setImportKey] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const handleToggleMaintenance = async () => {
    const newState = !isMaintenance;
    if (window.electronAPI) {
      await window.electronAPI.toggleMaintenanceMode(newState);
      setIsMaintenance(newState);
    }
  };

  const handleConfirmAction = async () => {
    setIsProcessing(true);
    setSyncMessage(null);
    try {
      if (modalState.type === "SYNC") {
        if (window.electronAPI) {
          const res = await window.electronAPI.syncNow();
          if (res.success) {
            setSyncMessage({ text: "Synchronization completed successfully.", isError: false });
          } else {
            setSyncMessage({ text: res.error || "Sync failed.", isError: true });
          }
        }
      } else if (modalState.type === "RESET") {
        if (window.electronAPI) await window.electronAPI.resetStorage();
        await new Promise(r => setTimeout(r, 1000));
      }
    } catch (e: any) {
      console.error(e);
      if (modalState.type === "SYNC") setSyncMessage({ text: e.message || "An error occurred during sync.", isError: true });
    } finally {
      setIsProcessing(false);
      setModalState({ isOpen: false, type: null });
      if (modalState.type === "SYNC") setTimeout(() => setSyncMessage(null), 5000);
    }
  };

  const handleImport = async () => {
    if (!importUrl || !importKey) return;
    setIsImporting(true);
    setImportMessage(null);
    try {
      const res = await window.electronAPI.importDatabase(importUrl, importKey);
      if (res.success) {
        setImportMessage({ text: "Database imported successfully!", isError: false });
        setTimeout(() => {
          setShowImportModal(false);
          setImportMessage(null);
          setImportUrl("");
          setImportKey("");
        }, 2000);
      } else {
        setImportMessage({ text: res.error || "Import failed.", isError: true });
      }
    } catch (e: any) {
      setImportMessage({ text: e.message || "System error during import.", isError: true });
    } finally {
      setIsImporting(false);
    }
  };

  const handleChangePassword = async () => {
    if (!newPassword) return;
    setIsUpdating(true);
    try {
      if (window.electronAPI) {
        await window.electronAPI.updateAdminPassword(newPassword);
      }
      setMessage("Master key updated successfully.");
      setNewPassword("");
      setTimeout(() => setMessage(""), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* System Control & Maintenance */}
        <div className="bento-card flex flex-col">
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 bg-orange-500/10 rounded-2xl border border-orange-500/20">
              <ShieldAlert className="w-6 h-6 text-orange-500" />
            </div>
            <div>
              <h3 className="text-xl font-semibold tracking-tight">System Control</h3>
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Maintenance &amp; Sync</p>
            </div>
          </div>

          <div className="space-y-8">
            <div className="flex items-center justify-between p-6 rounded-3xl bg-secondary/20 border border-border/50">
               <div>
                  <p className="text-sm font-bold tracking-tight">Maintenance Mode</p>
                  <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mt-1">Locks Terminal Access</p>
               </div>
               <button
                  onClick={handleToggleMaintenance}
                  className={`relative w-14 h-8 rounded-full transition-all duration-500 p-1 ${isMaintenance ? 'bg-orange-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}
               >
                  <div className={`w-6 h-6 rounded-full bg-white shadow-md transition-all duration-500 transform ${isMaintenance ? 'translate-x-6' : 'translate-x-0'}`} />
               </button>
            </div>

            <div className="flex flex-col gap-2 p-6 rounded-3xl bg-secondary/20 border border-border/50">
               <div className="flex items-center justify-between">
                 <div>
                    <p className="text-sm font-bold tracking-tight">Remote Sync</p>
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mt-1">Supabase Workforce DB</p>
                 </div>
                 <div className="flex gap-2">
                   <button
                      onClick={() => setShowImportModal(true)}
                      className="apple-button apple-button-secondary !py-2 !px-4 text-xs flex items-center gap-2"
                   >
                      <Database className="w-3 h-3" />
                      <span>Import DB</span>
                   </button>
                   <button
                      onClick={() => setModalState({ isOpen: true, type: "SYNC" })}
                      className="apple-button apple-button-primary !py-2 !px-4 text-xs flex items-center gap-2"
                   >
                      <Cloud className="w-3 h-3" />
                      <span>Sync Now</span>
                   </button>
                 </div>
               </div>
               
               <AnimatePresence>
                 {syncMessage && (
                   <motion.div
                     initial={{ opacity: 0, height: 0 }}
                     animate={{ opacity: 1, height: "auto" }}
                     exit={{ opacity: 0, height: 0 }}
                     className={`text-xs font-bold mt-2 px-2 flex items-center gap-2 ${syncMessage.isError ? "text-red-500" : "text-green-500"}`}
                   >
                     <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${syncMessage.isError ? "bg-red-500" : "bg-green-500"}`} />
                     {syncMessage.text}
                   </motion.div>
                 )}
               </AnimatePresence>
            </div>

            <div className="p-6 rounded-3xl bg-primary/5 border border-primary/10">
               <div className="flex items-center gap-3 mb-4">
                  <Info className="w-4 h-4 text-primary" />
                  <p className="text-xs font-bold uppercase tracking-widest text-primary">Data Integrity</p>
               </div>
               <p className="text-xs text-muted-foreground leading-relaxed">
                  The local database is cryptographically secured. Remote synchronization ensures data persistence across terminal failures.
               </p>
            </div>
          </div>
        </div>

        {/* System Security Card */}
        <div className="bento-card flex flex-col">
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 bg-red-500/10 rounded-2xl border border-red-500/20">
              <KeyRound className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <h3 className="text-xl font-semibold tracking-tight">Access Control</h3>
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Master Key Management</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="pt-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-2 block mb-4">New Master Key</label>
              <div className="flex gap-3">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new master key"
                  className="premium-input flex-1"
                />
                <button
                  onClick={handleChangePassword}
                  disabled={isUpdating || !newPassword}
                  className="apple-button apple-button-primary !px-5 flex items-center justify-center disabled:opacity-50"
                >
                  {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                </button>
              </div>
              {message && (
                <motion.p
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-xs font-bold text-green-500 mt-4 px-2 flex items-center gap-2"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  {message}
                </motion.p>
              )}
            </div>

            <div className="pt-10 mt-10 border-t border-border/50">
               <div className="flex flex-col gap-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-2">Advanced Operations</p>
                  <button onClick={() => setModalState({ isOpen: true, type: "RESET" })} className="apple-button apple-button-secondary w-full text-sm font-bold flex items-center justify-center gap-3 hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/30">
                     <HardDrive className="w-4 h-4" />
                     <span>Reset Local Storage</span>
                  </button>
                  <p className="text-[9px] text-center text-muted-foreground uppercase tracking-widest opacity-50 px-8">
                     Warning: This action will erase all local attendance records. Synchronize first.
                  </p>
               </div>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {modalState.isOpen && (
          <ActionModal
            isOpen={modalState.isOpen}
            type={modalState.type}
            title={modalState.type === "SYNC" ? "Force Synchronization" : "Reset Local Storage"}
            description={
              modalState.type === "SYNC" 
                ? "This will immediately push all local attendance logs and workforce changes to the remote Supabase database."
                : "This action will permanently delete all local attendance logs. Make sure you have synced your data first. This action cannot be undone."
            }
            actionLabel={modalState.type === "SYNC" ? "Start Sync" : "Erase Data"}
            isDestructive={modalState.type === "RESET"}
            isLoading={isProcessing}
            onConfirm={handleConfirmAction}
            onCancel={() => setModalState({ isOpen: false, type: null })}
          />
        )}
      </AnimatePresence>

      <Modal
        isOpen={showImportModal}
        onClose={() => !isImporting && setShowImportModal(false)}
        title="Import Remote Database"
        description="Paste your Supabase URL and Anon Key to import existing workforce records. This will not overwrite your local data, but merge them securely."
        icon={<Database className="w-8 h-8 sm:w-10 sm:h-10" />}
        iconClassName="bg-blue-500/10 border-blue-500/20 text-blue-500"
        maxWidth="md"
        preventOutsideClick={isImporting}
        footer={
          <div className="flex gap-4 w-full mt-6">
            <button
              onClick={() => setShowImportModal(false)}
              disabled={isImporting}
              className="flex-1 apple-button apple-button-secondary !py-4 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleImport}
              disabled={isImporting || !importUrl || !importKey}
              className="flex-1 apple-button !py-4 bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isImporting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Start Import"}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-2 block mb-2">Supabase URL</label>
            <input
              type="text"
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
              placeholder="https://your-project.supabase.co"
              className="premium-input w-full"
              disabled={isImporting}
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-2 block mb-2">Supabase Anon Key</label>
            <input
              type="password"
              value={importKey}
              onChange={(e) => setImportKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="premium-input w-full"
              disabled={isImporting}
            />
          </div>

          <AnimatePresence>
            {importMessage && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 5 }}
                className={`text-xs font-bold mt-4 px-2 flex items-center gap-2 ${importMessage.isError ? "text-red-500" : "text-green-500"}`}
              >
                {importMessage.isError ? (
                  <ShieldAlert className="w-4 h-4" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                {importMessage.text}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Modal>
    </>
  );
}
