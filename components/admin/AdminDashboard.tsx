"use client";

import { useState, useEffect } from "react";
import {
  LayoutGrid,
  Users,
  Settings,
  LogOut,
  Sun,
  Moon,
  History,
  ShieldCheck,
  Bell,
  Search,
  Command,
  Activity,
  Cloud,
  HardDrive
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "../ThemeProvider";
import Analytics from "./Analytics";
import InternManagement from "./InternManagement";
import AttendanceLogs from "./AttendanceLogs";
import ConfigPanel from "./ConfigPanel";
import SessionTimeout from "./SessionTimeout";
import PulsePanel from "./PulsePanel";
import ActionModal, { ModalType } from "./ActionModal";

interface AdminDashboardProps {
  onExit: () => void;
}

export default function AdminDashboard({ onExit }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"OVERVIEW" | "ATTENDANCE" | "WORKFORCE" | "SETTINGS">("OVERVIEW");
  const { theme, toggleTheme } = useTheme();
  const [stats, setStats] = useState({ totalPresent: 0, onTimeRate: 100, lateToday: 0 });
  const [mounted, setMounted] = useState(false);
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [modalState, setModalState] = useState<{ isOpen: boolean; type: ModalType }>({ isOpen: false, type: null });

  useEffect(() => {
    setMounted(true);
    const fetchData = async () => {
      if (window.electronAPI) {
        const mode = await window.electronAPI.getMaintenanceMode();
        setIsMaintenance(mode);
        const quickStats = await window.electronAPI.getQuickStats();
        setStats(quickStats);
      }
    };
    fetchData();
  }, []);

  if (!mounted) return null;

  const menuItems = [
    { id: "OVERVIEW", label: "Dashboard", icon: LayoutGrid },
    { id: "ATTENDANCE", label: "Attendance", icon: History },
    { id: "WORKFORCE", label: "Workforce", icon: Users },
    { id: "SETTINGS", label: "System Control", icon: Settings },
  ] as const;

  return (
    <div className="flex h-screen w-screen bg-background overflow-hidden selection:bg-primary selection:text-primary-foreground">
      <SessionTimeout onLogout={onExit} />

      {/* Sidebar - Apple-like fluid design */}
      <aside className="w-80 h-full border-r border-border/50 bg-secondary/10 flex flex-col z-50">
        <div className="p-10">
          <div className="flex items-center gap-4 mb-12">
            <div className="relative w-12 h-12 flex items-center justify-center">
              <img src="logo.png" alt="Lumen" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Lumen Workforce</h1>
              <p className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase">Admin Suite v1.1.2</p>
            </div>
          </div>

          <nav className="space-y-2">
            {menuItems.map((item) => (
              <div
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`sidebar-item ${activeTab === item.id ? "sidebar-item-active" : "sidebar-item-inactive"
                  }`}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.label}</span>
                {activeTab === item.id && (
                  <motion.div
                    layoutId="sidebar-indicator"
                    className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-foreground"
                  />
                )}
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-auto p-10 space-y-6">
          <div className="p-6 rounded-[2rem] bg-background border border-border/50 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-2 h-2 rounded-full ${isMaintenance ? 'bg-orange-500 animate-pulse' : 'bg-green-500'}`} />
              <span className="text-[10px] font-bold uppercase tracking-widest">
                {isMaintenance ? 'Maintenance Mode' : 'System Operational'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted-foreground text-[10px] font-bold uppercase">
                <HardDrive className="w-3 h-3" />
                <span>84% Cap</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground text-[10px] font-bold uppercase">
                <Cloud className="w-3 h-3" />
                <span>Synced</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-4 rounded-2xl bg-background border border-border/50 hover:bg-secondary transition-all active:scale-95 flex-1"
            >
              {theme === "dark" ? <Sun className="w-5 h-5 mx-auto" /> : <Moon className="w-5 h-5 mx-auto" />}
            </button>
            <button
              onClick={() => setModalState({ isOpen: true, type: "LOGOUT" })}
              className="p-4 rounded-2xl bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive hover:text-white transition-all active:scale-95 flex-1"
            >
              <LogOut className="w-5 h-5 mx-auto" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 h-full overflow-hidden flex flex-col relative">
        {/* Background Gradients */}
        <div className="absolute inset-0 pointer-events-none -z-10">
          <div className="absolute top-0 right-0 w-[50%] h-[50%] bg-primary/5 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 left-0 w-[40%] h-[40%] bg-blue-500/5 rounded-full blur-[100px]" />
        </div>

        {/* Global Search Bar */}
        <header className="h-24 px-12 flex items-center justify-between border-b border-border/30 bg-background/50 backdrop-blur-md z-40">
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search anything... (⌘K)"
              className="w-full bg-secondary/50 border border-transparent focus:border-border focus:bg-background rounded-3xl py-4 pl-16 pr-6 outline-none transition-all text-sm font-medium"
            />
            <div className="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-background border border-border shadow-sm">
              <Command className="w-3 h-3 text-muted-foreground" />
              <span className="text-[10px] font-bold text-muted-foreground">K</span>
            </div>
          </div>

          <div className="flex items-center gap-6 ml-12">
            <div className="flex flex-col items-right text-right">
              <p className="text-sm font-bold text-foreground">Admin Authority</p>
              <div className="flex items-center gap-2 justify-end">
                <ShieldCheck className="w-3 h-3 text-primary" />
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Master Key Access</span>
              </div>
            </div>
            <button className="relative p-4 rounded-2xl hover:bg-secondary transition-all">
              <Bell className="w-5 h-5" />
              <div className="absolute top-4 right-4 w-2 h-2 bg-primary rounded-full border-2 border-background" />
            </button>
          </div>
        </header>

        {/* Scrollable Content Wrapper */}
        <div className="flex-1 overflow-y-auto p-12 scrollbar-hide">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="max-w-6xl mx-auto"
            >
              {activeTab === "OVERVIEW" && (
                <div className="space-y-10">
                  <div className="flex items-center justify-between">
                    <h2 className="text-4xl font-bold tracking-tight">Overview</h2>
                    <div className="flex items-center gap-3 text-sm font-medium text-muted-foreground">
                      <Activity className="w-4 h-4 text-green-500" />
                      Live System Status
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-8">
                      <Analytics />
                      <div className="grid grid-cols-2 gap-8">
                        <div className="bento-card overflow-hidden">
                          <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-8">On-Time Rate</p>
                          <div className="flex items-center justify-between">
                            <h3 className="text-6xl font-light tracking-tighter">{stats.onTimeRate}%</h3>
                            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                              <Activity className="w-6 h-6 text-blue-500" />
                            </div>
                          </div>
                          <p className="text-xs text-blue-500 font-bold mt-4">System Performance Today</p>
                        </div>
                        <div className="bento-card overflow-hidden">
                          <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-8">Active Today</p>
                          <div className="flex items-center justify-between">
                            <h3 className="text-6xl font-light tracking-tighter">{stats.totalPresent}</h3>
                            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                              <Users className="w-6 h-6 text-primary" />
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground font-bold mt-4">{stats.lateToday} Late Arrivals</p>
                        </div>
                      </div>
                    </div>
                    <div className="lg:col-span-1">
                      <PulsePanel />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "ATTENDANCE" && <AttendanceLogs />}

              {activeTab === "WORKFORCE" && <InternManagement />}

              {activeTab === "SETTINGS" && <ConfigPanel isMaintenance={isMaintenance} setIsMaintenance={setIsMaintenance} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <AnimatePresence>
        {modalState.isOpen && (
          <ActionModal
            isOpen={modalState.isOpen}
            type={modalState.type}
            title="Terminate Session"
            description="Are you sure you want to log out of the Admin Suite? You will need your master key to regain access."
            actionLabel="Sign Out"
            isDestructive={true}
            onConfirm={() => {
              setModalState({ isOpen: false, type: null });
              onExit();
            }}
            onCancel={() => setModalState({ isOpen: false, type: null })}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
