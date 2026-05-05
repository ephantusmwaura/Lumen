"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldAlert, LogOut, Clock } from "lucide-react";

interface SessionTimeoutProps {
  onLogout: () => void;
  inactivityThreshold?: number; // minutes
  countdownThreshold?: number; // seconds
}

export default function SessionTimeout({ 
  onLogout, 
  inactivityThreshold = 2, 
  countdownThreshold = 30 
}: SessionTimeoutProps) {
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(countdownThreshold);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);

  const resetTimer = useCallback(() => {
    if (isCountingDown) {
      setIsCountingDown(false);
      setSecondsRemaining(countdownThreshold);
    }
    
    if (timerRef.current) clearTimeout(timerRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);

    timerRef.current = setTimeout(() => {
      setIsCountingDown(true);
    }, inactivityThreshold * 60 * 1000);
  }, [inactivityThreshold, countdownThreshold, isCountingDown]);

  useEffect(() => {
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    
    const handleActivity = () => resetTimer();
    
    events.forEach(event => document.addEventListener(event, handleActivity));
    resetTimer();

    return () => {
      events.forEach(event => document.removeEventListener(event, handleActivity));
      if (timerRef.current) clearTimeout(timerRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [resetTimer]);

  useEffect(() => {
    if (isCountingDown) {
      countdownRef.current = setInterval(() => {
        setSecondsRemaining(prev => {
          if (prev <= 1) {
            if (countdownRef.current) clearInterval(countdownRef.current);
            onLogout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [isCountingDown, onLogout]);

  return (
    <AnimatePresence>
      {isCountingDown && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-background/40 backdrop-blur-md"
        >
          <motion.div 
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            className="w-full max-w-md apple-glass rounded-[3rem] p-12 text-center shadow-2xl relative overflow-hidden"
          >
            {/* Background Glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-primary/10 rounded-full blur-3xl -z-10" />

            <div className="w-24 h-24 bg-primary/5 rounded-full flex items-center justify-center mx-auto mb-8 border border-primary/10 relative">
               <Clock className="w-10 h-10 text-primary animate-pulse" />
               <motion.div 
                 className="absolute inset-0 rounded-full border-2 border-primary/20"
                 animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                 transition={{ duration: 2, repeat: Infinity }}
               />
            </div>

            <h3 className="text-3xl font-semibold tracking-tight mb-4 text-foreground">Session Timing Out</h3>
            <p className="text-muted-foreground font-medium leading-relaxed mb-10">
              You've been inactive for a while. For your security, you'll be logged out in:
            </p>

            <div className="text-8xl font-thin tracking-tighter mb-12 text-primary">
              {secondsRemaining}<span className="text-2xl font-medium tracking-normal ml-2">s</span>
            </div>

            <div className="flex flex-col gap-4">
              <button 
                onClick={resetTimer}
                className="apple-button apple-button-primary w-full text-lg"
              >
                Continue Session
              </button>
              <button 
                onClick={onLogout}
                className="apple-button apple-button-secondary w-full text-lg flex items-center justify-center gap-2"
              >
                <LogOut className="w-5 h-5" />
                <span>Log Out Now</span>
              </button>
            </div>
            
            <div className="mt-8 flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.2em] font-bold text-muted-foreground opacity-50">
               <ShieldAlert className="w-3 h-3" />
               <span>Security Protocol Active</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
