"use client";

import { useState } from "react";
import { Search, User } from "lucide-react";

interface Intern {
  id: string;
  name: string;
  department: string;
}

interface InternSearchProps {
  interns: Intern[];
  onSelect: (intern: Intern) => void;
}

export default function InternSearch({ interns, onSelect }: InternSearchProps) {
  const [query, setQuery] = useState("");

  const filteredInterns = interns.filter(intern => 
    intern.name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="w-full glass-panel p-2 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md shadow-2xl">
      <div className="flex items-center px-4 py-3 border-b border-white/10">
        <Search className="w-6 h-6 text-zinc-400 mr-3" />
        <input
          type="text"
          placeholder="Search identity..."
          className="w-full bg-transparent text-2xl outline-none text-zinc-900 dark:text-white placeholder:text-zinc-600 font-light"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
      </div>
      <div className="max-h-[300px] overflow-y-auto p-2 scrollbar-hide">
        {filteredInterns.length === 0 ? (
          <div className="py-8 text-center text-zinc-500">No identity found.</div>
        ) : (
          <div className="flex flex-col gap-1">
            {filteredInterns.map((intern) => (
              <button
                key={intern.id}
                onClick={() => onSelect(intern)}
                className="flex items-center px-4 py-4 rounded-2xl hover:bg-white/10 transition-colors text-left group"
              >
                <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center mr-4 group-hover:bg-zinc-700 transition-colors">
                  <User className="w-6 h-6 text-zinc-300" />
                </div>
                <div>
                  <div className="text-xl font-medium text-zinc-900 dark:text-white">{intern.name}</div>
                  <div className="text-sm text-zinc-400">{intern.department}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
