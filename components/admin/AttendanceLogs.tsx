"use client";

import { useState, useEffect } from "react";
import { 
  Search, 
  Filter, 
  Download, 
  Plus, 
  Calendar, 
  Clock, 
  User, 
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  Loader2,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";

export default function AttendanceLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showManualEntry, setShowManualEntry] = useState(false);
  
  const fetchLogs = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const data = await window.electronAPI.getDetailedAttendance();
        setLogs(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(log => 
    log.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExport = async () => {
    if (window.electronAPI) {
      await window.electronAPI.exportToExcel();
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-4xl font-bold tracking-tight text-foreground">Attendance Logs</h2>
          <p className="text-muted-foreground font-medium mt-2">Comprehensive record of all workforce activity</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={handleExport}
            className="apple-button apple-button-secondary flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button 
            onClick={() => setShowManualEntry(true)}
            className="apple-button apple-button-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Manual Entry</span>
          </button>
        </div>
      </div>

      <div className="bento-card !p-0 overflow-hidden">
        <div className="p-6 border-b border-border/50 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-secondary/10">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search by student name or email..." 
              className="premium-input w-full !pl-12 !py-3 text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2">
            <button className="p-3 rounded-2xl bg-background border border-border/50 text-muted-foreground hover:text-foreground transition-all">
              <Filter className="w-4 h-4" />
            </button>
            <div className="h-8 w-px bg-border/50 mx-2" />
            <div className="flex items-center gap-1">
              <button className="p-2 rounded-xl hover:bg-secondary transition-all disabled:opacity-30">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-xs font-bold px-4">Page 1 of 12</span>
              <button className="p-2 rounded-xl hover:bg-secondary transition-all">
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground border-b border-border/50">
                <th className="px-8 py-5">Student</th>
                <th className="px-8 py-5">Event Type</th>
                <th className="px-8 py-5">Timestamp</th>
                <th className="px-8 py-5">Status</th>
                <th className="px-8 py-5">Method</th>
                <th className="px-8 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-24 text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary opacity-20" />
                    <p className="text-sm font-medium text-muted-foreground mt-4">Fetching secure logs...</p>
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-24 text-center">
                    <AlertCircle className="w-10 h-10 mx-auto text-muted-foreground opacity-20 mb-4" />
                    <p className="text-sm font-medium text-muted-foreground">No attendance records found.</p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-secondary/20 transition-colors group">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-2xl bg-primary/5 flex items-center justify-center border border-primary/10">
                          <User className="w-5 h-5 text-primary/40" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm tracking-tight">{log.name}</p>
                          <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{log.department || 'General'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2">
                        {log.type === 'CLOCK_IN' ? (
                          <div className="flex items-center gap-2 text-blue-500 font-bold text-[10px] tracking-widest bg-blue-500/5 px-3 py-1 rounded-full border border-blue-500/10">
                            <Clock className="w-3 h-3" />
                            CLOCK IN
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-orange-500 font-bold text-[10px] tracking-widest bg-orange-500/5 px-3 py-1 rounded-full border border-orange-500/10">
                            <Clock className="w-3 h-3" />
                            CLOCK OUT
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                        {format(new Date(log.timestamp), "MMM dd, yyyy · HH:mm")}
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-widest border ${
                        log.status === 'ON_TIME' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 
                        log.status === 'EARLY' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' : 
                        'bg-red-500/10 text-red-500 border-red-500/20'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="px-8 py-5">
                       {log.manual ? (
                         <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                           <div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                           Manual
                         </span>
                       ) : (
                         <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest flex items-center gap-2">
                           <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                           Terminal
                         </span>
                       )}
                    </td>
                    <td className="px-8 py-5 text-right">
                      <button className="p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-all">
                        <MoreHorizontal className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
