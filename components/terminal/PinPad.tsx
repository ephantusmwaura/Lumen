"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, CheckCircle2, XCircle, LogIn, LogOut } from "lucide-react";

interface Intern {
  id: string;
  name: string;
}

interface PinPadProps {
  intern: Intern;
  onCancel: () => void;
  onSuccess: () => void;
}

export default function PinPad({ intern, onCancel, onSuccess }: PinPadProps) {
  const [pin, setPin] = useState("");
  const [isError, setIsError] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockoutTimer, setLockoutTimer] = useState(0);
  const [status, setStatus] = useState<"IDLE" | "VERIFYING" | "CHOOSE_ACTION" | "SUCCESS" | "FAILURE">("IDLE");
  const [statusMessage, setStatusMessage] = useState("");
  
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === "IDLE" && lockoutTimer === 0) {
      inputRef.current?.focus();
    }
  }, [status, lockoutTimer]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (lockoutTimer > 0) {
      interval = setInterval(() => {
        setLockoutTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [lockoutTimer]);

  const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (lockoutTimer > 0 || status !== "IDLE") return;
    
    // Only allow digits
    const val = e.target.value.replace(/\D/g, "");
    if (val.length <= 4) {
      setPin(val);
      setIsError(false);
      
      if (val.length === 4) {
        setStatus("VERIFYING");
        try {
          const isValid = await window.electronAPI.verifyPin(intern.id, val);
          if (isValid) {
            setStatus("CHOOSE_ACTION");
          } else {
            setIsError(true);
            setAttempts((prev) => prev + 1);
            setPin("");
            setStatus("IDLE");
            
            if (attempts + 1 >= 3) {
              setStatus("FAILURE");
              setStatusMessage("Too many attempts. Locked out for 30s.");
              setLockoutTimer(30);
              setTimeout(() => {
                setStatus("IDLE");
                setAttempts(0);
              }, 30000);
            } else {
              setTimeout(() => setIsError(false), 500); // Reset shake animation
            }
          }
        } catch (error) {
          console.error("PIN verification error:", error);
          setStatus("IDLE");
          setPin("");
        }
      }
    }
  };

  const handleAction = async (type: "CLOCK_IN" | "CLOCK_OUT") => {
    try {
      const response = await window.electronAPI.logAttendance(intern.id, type);
      if (response && response.success) {
        setStatus("SUCCESS");
        setStatusMessage(type === "CLOCK_IN" ? `Welcome, ${intern.name}` : `Goodbye, ${intern.name}`);
        onSuccess();
      } else {
        setStatus("FAILURE");
        setStatusMessage(response?.error || "Failed to log attendance.");
        setTimeout(() => {
          setStatus("IDLE");
          setPin("");
        }, 4000);
      }
    } catch (error) {
      console.error("Error logging attendance:", error);
      setStatus("FAILURE");
      setStatusMessage("System error. Contact administrator.");
      setTimeout(() => {
        setStatus("IDLE");
        setPin("");
      }, 4000);
    }
  };

  if (status === "SUCCESS" || status === "FAILURE") {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-white/5 backdrop-blur-md rounded-3xl border border-white/10 shadow-2xl w-full h-[450px]">
        {status === "SUCCESS" ? (
          <CheckCircle2 className="w-24 h-24 text-green-400 mb-6" />
        ) : (
          <XCircle className="w-24 h-24 text-red-500 mb-6" />
        )}
        <h2 className="text-2xl font-light text-center">{statusMessage}</h2>
      </div>
    );
  }

  if (status === "CHOOSE_ACTION") {
    return (
      <div className="bg-white/5 backdrop-blur-md rounded-3xl border border-white/10 shadow-2xl p-8 w-full h-[450px] flex flex-col justify-center items-center">
        <h2 className="text-3xl font-medium mb-2">{intern.name}</h2>
        <p className="text-muted-foreground mb-12">Select your action</p>
        
        <div className="flex gap-6 w-full max-w-sm">
          <button
            onClick={() => handleAction("CLOCK_IN")}
            className="flex-1 flex flex-col items-center gap-3 p-6 rounded-2xl bg-green-500/10 hover:bg-green-500/20 border border-green-500/30 text-green-500 transition-all active:scale-95"
          >
            <LogIn className="w-10 h-10" />
            <span className="font-semibold tracking-wider uppercase text-sm">Clock In</span>
          </button>
          
          <button
            onClick={() => handleAction("CLOCK_OUT")}
            className="flex-1 flex flex-col items-center gap-3 p-6 rounded-2xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-500 transition-all active:scale-95"
          >
            <LogOut className="w-10 h-10" />
            <span className="font-semibold tracking-wider uppercase text-sm">Clock Out</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="bg-white/5 backdrop-blur-md rounded-3xl border border-white/10 shadow-2xl p-6 w-full cursor-text relative overflow-hidden h-[450px] flex flex-col"
      onClick={() => inputRef.current?.focus()}
    >
      {/* Invisible native input for capturing keystrokes */}
      <input
        ref={inputRef}
        type="password"
        inputMode="numeric"
        maxLength={4}
        value={pin}
        onChange={handleInputChange}
        className="absolute inset-0 opacity-0 cursor-text"
        autoFocus
        disabled={lockoutTimer > 0 || status !== "IDLE"}
      />

      <div className="flex items-center mb-12">
        <button onClick={onCancel} className="p-2 -ml-2 rounded-full hover:bg-white/10 transition-colors z-10 relative">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="ml-2 relative z-10">
          <h2 className="text-2xl font-medium">{intern.name}</h2>
          <p className="text-sm text-zinc-400">Type your 4-digit PIN</p>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center">
        <motion.div 
          animate={isError ? "shake" : ""}
          className="flex justify-center gap-6 mb-8"
        >
          {[...Array(4)].map((_, i) => (
            <div 
              key={i} 
              className={`w-5 h-5 rounded-full border-[3px] transition-all duration-200 ${
                i < pin.length ? "bg-white border-white scale-110 shadow-[0_0_15px_rgba(255,255,255,0.8)]" : "border-zinc-600 bg-transparent"
              } ${isError ? "border-red-500 bg-red-500 shadow-none scale-100" : ""}`}
            />
          ))}
        </motion.div>

        {lockoutTimer > 0 ? (
          <div className="text-center text-red-400 font-medium tracking-wide">
            Locked out: {lockoutTimer}s
          </div>
        ) : (
          <div className="text-center text-muted-foreground font-medium text-sm">
            {status === "VERIFYING" ? "Verifying..." : "Awaiting keyboard input..."}
          </div>
        )}
      </div>
    </div>
  );
}
