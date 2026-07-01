"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Search, Loader2, X, Clock, ArrowRight, FileText, Users, Columns3, Mic, FolderOpen } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

interface SearchResult {
  query: string;
  results: Record<string, any[]>;
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  projects: <FolderOpen className="w-4 h-4" />,
  meetings: <Mic className="w-4 h-4" />,
  transcripts: <FileText className="w-4 h-4" />,
  tasks: <Columns3 className="w-4 h-4" />,
  members: <Users className="w-4 h-4" />,
};

const TYPE_LABELS: Record<string, string> = {
  projects: "Projects",
  meetings: "Meetings",
  transcripts: "Transcripts",
  tasks: "Tasks",
  members: "Members",
};

const RECENT_SEARCHES_KEY = "smat_recent_searches";
const MAX_RECENT = 10;

function getRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || "[]");
  } catch {
    return [];
  }
}

function addRecentSearch(query: string) {
  const recent = getRecentSearches().filter((s) => s !== query);
  recent.unshift(query);
  localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(recent.slice(0, MAX_RECENT)));
}

export default function GlobalSearchBar() {
  const { getToken } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    setRecentSearches(getRecentSearches());
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
      if (e.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const doSearch = useCallback(async (q: string, type?: string) => {
    if (!q.trim()) {
      setResults(null);
      setOpen(false);
      return;
    }
    setLoading(true);
    setOpen(true);
    try {
      const params = new URLSearchParams({ q: q.trim() });
      if (type) params.set("type", type);
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const token = await getToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch(`/api/v1/search/?${params.toString()}`, {
        headers,
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  const handleInputChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(value, selectedType), 300);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      addRecentSearch(query.trim());
      setRecentSearches(getRecentSearches());
      doSearch(query, selectedType);
    }
  };

  const handleSelectRecent = (q: string) => {
    setQuery(q);
    addRecentSearch(q);
    setRecentSearches(getRecentSearches());
    doSearch(q, selectedType);
  };

  const handleClearSearch = () => {
    setQuery("");
    setResults(null);
    setOpen(false);
    inputRef.current?.focus();
  };

  const handleNavigate = (url: string) => {
    setOpen(false);
    router.push(url);
  };

  const totalResults = results
    ? Object.values(results.results).reduce((acc, arr) => acc + arr.length, 0)
    : 0;

  return (
    <div ref={dropdownRef} className="relative w-full max-w-lg">
      <form onSubmit={handleSubmit} className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737686] dark:text-[#8c909f]" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => {
            setOpen(true);
            if (query.trim()) doSearch(query, selectedType);
          }}
          placeholder="Search... (Cmd+K)"
          className="w-full h-9 pl-9 pr-8 text-sm bg-[#f5f4f0] dark:bg-[#1e293b] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] placeholder:text-[#737686]/50 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 dark:focus:ring-[#3b82f6]/30 focus:border-[#2563eb] dark:focus:border-[#3b82f6] transition-all"
        />
        {query && (
          <button
            type="button"
            onClick={handleClearSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737686] dark:text-[#8c909f] hover:text-[#0b1c30] dark:hover:text-[#dae2fd]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {open && (
        <div className="absolute top-full mt-2 left-0 right-0 bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[12px] shadow-xl z-50 max-h-[480px] flex flex-col overflow-hidden">
          <div className="flex items-center gap-1 px-3 py-2 border-b border-[#737686]/20 dark:border-[#334155] overflow-x-auto">
            {["", "projects", "meetings", "transcripts", "tasks", "members"].map((type) => (
              <button
                key={type}
                onClick={() => {
                  setSelectedType(type);
                  if (query.trim()) doSearch(query, type);
                }}
                className={`px-2.5 py-1 text-xs rounded-[6px] whitespace-nowrap transition-colors ${
                  selectedType === type
                    ? "bg-[#2563eb]/10 dark:bg-[#3b82f6]/20 text-[#2563eb] dark:text-[#3b82f6] font-medium"
                    : "text-[#737686] dark:text-[#8c909f] hover:bg-[#eff4ff] dark:hover:bg-[#1e293b]"
                }`}
              >
                {type ? TYPE_LABELS[type] || type : "All"}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-5 h-5 animate-spin text-[#737686]" />
              </div>
            ) : !query.trim() && recentSearches.length > 0 ? (
              <div>
                <div className="px-4 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#737686] dark:text-[#8c909f]">
                  Recent Searches
                </div>
                {recentSearches.map((sq, i) => (
                  <button
                    key={i}
                    onClick={() => handleSelectRecent(sq)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#434655] dark:text-[#c2c6d6] hover:bg-[#eff4ff] dark:hover:bg-[#1e293b] transition-colors text-left"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#737686]" />
                    {sq}
                  </button>
                ))}
              </div>
            ) : results && totalResults > 0 ? (
              Object.entries(results.results).map(([type, items]) =>
                items.length > 0 ? (
                  <div key={type}>
                    <div className="px-4 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#737686] dark:text-[#8c909f]">
                      {TYPE_LABELS[type] || type} ({items.length})
                    </div>
                    {items.slice(0, 5).map((item: any) => {
                      const url =
                        type === "projects"
                          ? `/dashboard?project=${item.id}`
                          : type === "meetings"
                          ? `/dashboard/transcript?meeting=${item.id}`
                          : type === "transcripts"
                          ? `/dashboard/transcript?meeting=${item.meeting_id}&segment=${item.id}`
                          : type === "tasks"
                          ? `/dashboard/agile-board?task=${item.id}`
                          : type === "members"
                          ? `/dashboard/members`
                          : "/dashboard";
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleNavigate(url)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-[#eff4ff] dark:hover:bg-[#1e293b] transition-colors text-left"
                        >
                          <span className="flex-shrink-0 text-[#737686]">
                            {TYPE_ICONS[type]}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-[#0b1c30] dark:text-[#dae2fd] truncate">
                              {type === "transcripts"
                                ? item.text?.substring(0, 80) + (item.text?.length > 80 ? "..." : "")
                                : type === "members"
                                ? item.display_name || item.username || item.email
                                : item.title || item.name}
                            </p>
                            <p className="text-xs text-[#737686] dark:text-[#8c909f] truncate">
                              {type === "transcripts" && item.speaker_label
                                ? `${item.speaker_label} · ${item.start_time}s`
                                : type === "tasks"
                                ? `${item.status} · ${item.kanban_column}`
                                : type === "meetings"
                                ? item.processing_status
                                : type === "members"
                                ? item.email
                                : ""}
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 flex-shrink-0 text-[#737686]" />
                        </button>
                      );
                    })}
                  </div>
                ) : null
              )
            ) : results && totalResults === 0 ? (
              <div className="py-12 text-center">
                <Search className="w-8 h-8 mx-auto mb-2 text-[#737686]/40" />
                <p className="text-sm text-[#737686] dark:text-[#8c909f]">No results found</p>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
