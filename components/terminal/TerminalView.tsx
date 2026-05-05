"use client";

import { useState, useEffect } from "react";
import InternSearch from "./InternSearch";
import PinPad from "./PinPad";
import AdminDashboard from "../admin/AdminDashboard";
import { AnimatePresence, motion } from "framer-motion";
import AdminLogin from "../admin/AdminLogin";
import { useTheme } from "../ThemeProvider";
import { Moon, Sun, ShieldAlert } from "lucide-react";
import SplashScreen from "./SplashScreen";

export default function TerminalView() {
  const [time, setTime] = useState(new Date());
  const [selectedIntern, setSelectedIntern] = useState<any>(null);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [interns, setInterns] = useState<any[]>([]);
  const [showSplash, setShowSplash] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
    // Show splash after a tiny delay to ensure client-side only
    const showTimer = setTimeout(() => setShowSplash(true), 50);
    
    // Safety unmount after 10 seconds in case splash gets stuck
    const safetyTimer = setTimeout(() => {
      setShowSplash(false);
    }, 10000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(safetyTimer);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const loadInterns = async () => {
      try {
        if (window.electronAPI) {
          const data = await window.electronAPI.getInterns();
          setInterns(data);
        }
      } catch (err) {
        console.error("Failed to fetch interns:", err);
      }
    };
    
    if (!isAdminMode) {
      loadInterns();
    }
  }, [isAdminMode]);

  const [isMaintenance, setIsMaintenance] = useState(false);

  useEffect(() => {
    const checkMaintenance = async () => {
      if (window.electronAPI) {
        const mode = await window.electronAPI.getMaintenanceMode();
        setIsMaintenance(mode);
      }
    };
    checkMaintenance();
    const interval = setInterval(checkMaintenance, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleLogoDoubleClick = () => setShowAdminLogin(true);
  const handleReset = () => setSelectedIntern(null);

  // Prevent hydration mismatch by returning null until mounted
  if (!mounted) return <div className="h-screen w-screen bg-white" />;

  if (isAdminMode) {
    return <AdminDashboard onExit={() => { setIsAdminMode(false); setShowAdminLogin(false); }} />;
  }

  if (isMaintenance && !showAdminLogin) {
    return (
      <div className="h-screen w-screen bg-background flex flex-col items-center justify-center p-12 text-center overflow-hidden">
        <div className="absolute inset-0 z-0 pointer-events-none" style={{
          background: 'radial-gradient(circle at 0% 0%, rgba(249, 115, 22, 0.05) 0%, transparent 40%), radial-gradient(circle at 100% 100%, rgba(249, 115, 22, 0.05) 0%, transparent 40%)'
        }}>
        </div>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="z-10 flex flex-col items-center gap-12"
        >
          <div onDoubleClick={handleLogoDoubleClick} className="relative w-32 h-32 opacity-20 hover:opacity-100 transition-opacity cursor-help flex items-center justify-center">
            <img src="logo.png" alt="Lumen" className="w-full h-full object-contain grayscale" />
          </div>
          
          <div className="space-y-6">
             <div className="w-20 h-20 bg-orange-500/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-orange-500/20">
                <ShieldAlert className="w-10 h-10 text-orange-500 animate-pulse" />
             </div>
             <h2 className="text-5xl font-extralight tracking-tight">System Offline</h2>
             <p className="text-muted-foreground text-lg font-light tracking-[0.1em] max-w-md mx-auto">
                Lumen is currently undergoing scheduled maintenance. Please contact your administrator for more information.
             </p>
          </div>
          
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.4em] text-muted-foreground opacity-40">
             <div className="w-1.5 h-1.5 rounded-full bg-orange-500" />
             Maintenance Protocol Active
          </div>
        </motion.div>
      </div>
    );
  }

  const timeStr = time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  const dateStr = time.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-background">
      <AnimatePresence>
        {showSplash && (
          <SplashScreen key="splash" onComplete={() => setShowSplash(false)} />
        )}
      </AnimatePresence>

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: showSplash ? 0 : 1 }}
        transition={{ duration: 0.8 }}
        className="relative flex flex-col items-center justify-center h-full text-foreground p-12"
      >
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none" style={{
          background: 'radial-gradient(circle at 0% 0%, rgba(59, 130, 246, 0.08) 0%, transparent 40%), radial-gradient(circle at 100% 100%, rgba(168, 85, 247, 0.08) 0%, transparent 40%)'
        }}>
        </div>

        <div className="absolute top-6 right-6 z-50">
          <button onClick={toggleTheme} className="p-3 rounded-full apple-glass transition-transform hover:scale-110 active:scale-95">
            {theme === "dark" ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5 text-slate-700" />}
          </button>
        </div>

        <AnimatePresence>
          {showAdminLogin && (
            <AdminLogin
              onSuccess={() => { setShowAdminLogin(false); setIsAdminMode(true); }}
              onCancel={() => setShowAdminLogin(false)}
            />
          )}
        </AnimatePresence>

        <div className="z-10 flex flex-col items-center gap-12 w-full max-w-4xl">
          <div className="flex flex-col items-center gap-6">
            <div onDoubleClick={handleLogoDoubleClick} className="relative w-24 h-24 cursor-pointer hover:scale-105 transition-transform flex items-center justify-center">
              <img src="logo.png" alt="Lumen" className="w-full h-full object-contain" />
            </div>
            <div className="text-center">
              <h1 className="text-8xl font-extralight tracking-tighter mb-2">{timeStr}</h1>
              <p className="text-lg text-muted-foreground font-light tracking-[0.2em] uppercase">{dateStr}</p>
            </div>
          </div>

          <div className="w-full max-w-2xl min-h-[400px] flex items-center justify-center">
            <AnimatePresence mode="wait">
              {!selectedIntern ? (
                <motion.div key="search" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full apple-glass rounded-[2.5rem] p-8 shadow-2xl">
                  <div className="text-center mb-8">
                    <h2 className="text-2xl font-medium">Welcome</h2>
                    <p className="text-sm text-muted-foreground">Select your name to begin</p>
                  </div>
                  <InternSearch interns={interns} onSelect={setSelectedIntern} />
                </motion.div>
              ) : (
                <motion.div key="pinpad" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="w-full max-w-md apple-glass rounded-[2.5rem] p-8 shadow-2xl">
                  <PinPad intern={selectedIntern} onCancel={handleReset} onSuccess={() => setTimeout(handleReset, 3000)} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="opacity-60 text-[10px] tracking-[0.4em] font-medium uppercase mt-12">
            Lumen Workforce Intelligence
          </div>
        </div>
      </motion.div>
    </div>
  );
}
