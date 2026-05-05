"use client";

import { Activity } from "lucide-react";
import { useState, useEffect } from "react";

export default function PulsePanel() {
  const [pulseData, setPulseData] = useState<any[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        if (window.electronAPI) {
          const data = await window.electronAPI.getPulseData();
          setPulseData(data);
        }
      } catch (e) {
        console.error("Failed to load pulse data", e);
      }
    };
    
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bento-card h-full flex flex-col !p-0 overflow-hidden">
      <div className="p-6 border-b border-border/50 flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-3">
          Live Pulse
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        </h3>
        <Activity className="w-4 h-4 text-muted-foreground" />
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 scrollbar-hide space-y-3">
        {pulseData.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-sm opacity-50 space-y-4">
            <div className="w-12 h-12 rounded-full border-2 border-dashed border-border flex items-center justify-center">
               <Activity className="w-6 h-6" />
            </div>
            <p>Waiting for activity...</p>
          </div>
        ) : (
          pulseData.map((event) => (
            <div key={event.id} className="p-4 rounded-3xl bg-secondary/30 border border-border/20 transition-all hover:bg-secondary/50 group">
              <div className="flex justify-between items-start mb-3">
                <span className="font-semibold text-sm">{event.name}</span>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-wider ${
                  event.type === 'CLOCK_IN' ? 'bg-blue-500/10 text-blue-500' : 'bg-orange-500/10 text-orange-500'
                }`}>
                  {event.type === 'CLOCK_IN' ? 'CLOCK IN' : 'CLOCK OUT'}
                </span>
                <span className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-wider ${
                  event.status === 'ON_TIME' ? 'bg-green-500/10 text-green-500' : 
                  event.status === 'EARLY' ? 'bg-yellow-500/10 text-yellow-500' : 'bg-red-500/10 text-red-500'
                }`}>
                  {event.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
