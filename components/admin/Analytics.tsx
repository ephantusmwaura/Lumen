"use client";

import { useState, useEffect } from "react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { TrendingUp, Users, Clock, AlertCircle } from "lucide-react";

export default function Analytics() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const analyticsData = await (window as any).electronAPI.getAnalytics();
        // The data might come in as [40, 70...] or as the structured objects
        // If it's the structured objects (as we want it to be), we use it directly
        // For now, if it's empty, it will correctly show an empty state
        setData(analyticsData || []);
      } catch (error) {
        console.error("Failed to fetch analytics:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="apple-glass !bg-background/80 p-4 rounded-2xl border border-border shadow-xl backdrop-blur-md">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">{label}</p>
          <div className="space-y-1">
            {payload.map((entry: any, index: number) => (
              <div key={index} className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                <span className="text-sm font-semibold">{entry.value} {entry.name}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Main Trend Chart */}
        <div className="bento-card col-span-1 md:col-span-2">
           <div className="flex items-center justify-between mb-10">
              <div>
                 <h3 className="text-2xl font-bold tracking-tight">Attendance Velocity</h3>
                 <p className="text-muted-foreground text-xs font-medium mt-1 uppercase tracking-widest">Weekly Performance Overview</p>
              </div>
              <div className="flex items-center gap-4">
                 <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">On Time</span>
                 </div>
                 <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Late</span>
                 </div>
              </div>
           </div>

           <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={data}>
                    <defs>
                       <linearGradient id="colorOnTime" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                       </linearGradient>
                       <linearGradient id="colorLate" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                       </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.5} />
                    <XAxis 
                       dataKey="name" 
                       axisLine={false} 
                       tickLine={false} 
                       tick={{ fontSize: 10, fontWeight: 700, fill: 'hsl(var(--muted-foreground))' }} 
                       dy={10}
                    />
                    <YAxis 
                       axisLine={false} 
                       tickLine={false} 
                       tick={{ fontSize: 10, fontWeight: 700, fill: 'hsl(var(--muted-foreground))' }} 
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1, strokeDasharray: '4 4' }} />
                    <Area 
                       type="monotone" 
                       dataKey="onTime" 
                       name="On Time"
                       stroke="hsl(var(--primary))" 
                       strokeWidth={3}
                       fillOpacity={1} 
                       fill="url(#colorOnTime)" 
                    />
                    <Area 
                       type="monotone" 
                       dataKey="late" 
                       name="Late"
                       stroke="#ef4444" 
                       strokeWidth={2}
                       strokeDasharray="5 5"
                       fillOpacity={1} 
                       fill="url(#colorLate)" 
                    />
                 </AreaChart>
              </ResponsiveContainer>
           </div>
        </div>

        {/* Daily Distribution */}
        <div className="bento-card">
           <h3 className="text-xl font-bold tracking-tight mb-8">Daily Distribution</h3>
           <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={data}>
                    <XAxis 
                       dataKey="name" 
                       axisLine={false} 
                       tickLine={false} 
                       tick={{ fontSize: 10, fontWeight: 700, fill: 'hsl(var(--muted-foreground))' }} 
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="present" radius={[10, 10, 10, 10]} barSize={20}>
                       {data.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 4 ? 'hsl(var(--primary))' : 'hsl(var(--primary) / 0.2)'} />
                       ))}
                    </Bar>
                 </BarChart>
              </ResponsiveContainer>
           </div>
        </div>

        {/* Insights */}
        <div className="bento-card bg-primary text-primary-foreground relative overflow-hidden group">
           <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-3xl transition-transform group-hover:scale-150" />
           <TrendingUp className="w-10 h-10 mb-6 opacity-50" />
           <h3 className="text-2xl font-bold tracking-tight mb-4">System Insight</h3>
           <p className="text-primary-foreground/80 font-medium leading-relaxed">
              {data.some(d => d.present > 0) 
                ? "Attendance trends are being processed. Check back soon for deeper insights into student engagement and peak arrival times."
                : "No attendance data collected yet. Once students start checking in, this panel will show performance trends and automated insights."
              }
           </p>
           <button className="mt-8 px-6 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-xs font-bold uppercase tracking-widest transition-all">
              Refresh Data
           </button>
        </div>
      </div>
    </div>
  );
}
