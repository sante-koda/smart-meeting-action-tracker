"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useUser, useAuth } from "@clerk/nextjs";
import NotificationCenter from "@/components/notifications/NotificationCenter";
import GlobalSearchBar from "@/components/search/GlobalSearchBar";
import {
  LayoutDashboard, Mic, FileText, Columns3, SplitSquareHorizontal,
  FileClock, Users, Bell, Activity, BarChart3, Settings, User,
  Archive, Download, Menu, X, ChevronDown, ChevronRight, Loader2, Plus
} from "lucide-react";
import { ProjectProvider } from "@/context/ProjectContext";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

const sidebarLinks = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/recorder", label: "Recorder", icon: Mic },
  { href: "/dashboard/transcript", label: "Transcript", icon: FileText },
  { href: "/dashboard/agile-board", label: "Agile Board", icon: Columns3 },
  { href: "/dashboard/deduplication", label: "Deduplication", icon: SplitSquareHorizontal },
  { href: "/dashboard/evidence", label: "Evidence", icon: FileClock },
  { href: "/dashboard/members", label: "Members", icon: Users },
  { href: "/dashboard/activity", label: "Activity", icon: Activity },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/archive", label: "Archive", icon: Archive },
  { href: "/dashboard/export", label: "Export", icon: Download },
  { href: "/dashboard/profile", label: "Profile", icon: User },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

interface Project {
  id: string;
  name: string;
  role: string;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useUser();
  const { isLoaded, getToken } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    (async () => {
      try {
        const token = await getToken();
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;
        const res = await fetch("/api/v1/projects/", { headers, credentials: "include" });
        if (res.ok) {
          const data: Project[] = await res.json();
          setProjects(data);
          if (data.length > 0) setActiveProject(data[0]);
        } else {
          setFetchError(true);
        }
      } catch {
        setFetchError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  return (
    <div className="min-h-screen bg-[#f8f9ff] dark:bg-[#0b1326] flex">
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-[280px] bg-white dark:bg-[#171f33] border-r border-[#737686]/20 dark:border-[#334155]
        transform transition-transform duration-200 ease-in-out
        lg:translate-x-0 lg:static lg:z-auto
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
      `}>
        <div className="flex flex-col h-full">
          <div className="h-16 flex items-center justify-between px-6 border-b border-[#737686]/20 dark:border-[#334155]">
            <Link href="/dashboard" className="text-lg font-bold tracking-tight text-[#0b1c30] dark:text-[#dae2fd]">
              SMAT
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-[#434655] dark:text-[#c2c6d6] hover:text-[#0b1c30] dark:hover:text-[#dae2fd]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-4 pt-4 pb-2">
            {loading ? (
              <div className="flex items-center gap-2 px-3 py-2.5 text-sm text-[#737686] dark:text-[#8c909f]">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading...
              </div>
            ) : fetchError ? (
              <div className="px-3 py-2.5 text-sm text-red-500 dark:text-red-400">
                Failed to load projects
              </div>
            ) : (
              <div className="relative">
                <button
                  onClick={() => setProjectOpen(!projectOpen)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-[8px] dark:rounded-[4px] border border-[#737686]/20 dark:border-[#334155] bg-[#eff4ff] dark:bg-[#1e293b] text-sm text-[#0b1c30] dark:text-[#dae2fd] hover:bg-[#e5eeff] dark:hover:bg-[#222a3d] transition-colors"
                >
                  <span className="font-medium truncate">{activeProject ? activeProject.name : "No project"}</span>
                  {projects.length > 0 && (projectOpen ? <ChevronDown className="w-4 h-4 flex-shrink-0" /> : <ChevronRight className="w-4 h-4 flex-shrink-0" />)}
                </button>
                {projectOpen && projects.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-[#222a3d] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] dark:rounded-[4px] shadow-lg z-10 py-1">
                    {projects.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => { setActiveProject(p); setProjectOpen(false); }}
                        className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                          p.id === activeProject?.id
                            ? "bg-[#2563eb]/10 dark:bg-[#3b82f6]/20 text-[#2563eb] dark:text-[#3b82f6] font-medium"
                            : "text-[#434655] dark:text-[#c2c6d6] hover:bg-[#eff4ff] dark:hover:bg-[#171f33]"
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                    <Link href="/dashboard/settings"
                      onClick={() => setProjectOpen(false)}
                      className="flex items-center gap-2 w-full text-left px-3 py-2 text-sm text-[#2563eb] dark:text-[#3b82f6] border-t border-[#737686]/10 dark:border-[#334155]/50 mt-1 pt-2 hover:bg-[#eff4ff] dark:hover:bg-[#171f33] transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create Project
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto">
            {sidebarLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 text-sm rounded-[8px] dark:rounded-[4px] transition-colors ${
                    isActive
                      ? "bg-[#2563eb]/10 dark:bg-[#3b82f6]/20 text-[#2563eb] dark:text-[#3b82f6] font-semibold"
                      : "text-[#434655] dark:text-[#c2c6d6] hover:bg-[#eff4ff] dark:hover:bg-[#222a3d]"
                  }`}
                >
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="px-4 py-4 border-t border-[#737686]/20 dark:border-[#334155]">
            <div className="flex items-center gap-3">
              <UserButton />
              <div className="text-xs min-w-0">
                <p className="font-medium text-[#0b1c30] dark:text-[#dae2fd] truncate">
                  {user?.fullName || user?.username || "User"}
                </p>
                <p className="text-[#737686] dark:text-[#8c909f] truncate">
                  {activeProject ? (projects.find(p => p.id === activeProject.id)?.role === "LEADER" ? "Project Leader" : "Member") : "No project"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 flex items-center justify-between px-4 md:px-6 border-b border-[#737686]/20 dark:border-[#334155] bg-white dark:bg-[#171f33]">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 text-[#434655] dark:text-[#c2c6d6] hover:text-[#0b1c30] dark:hover:text-[#dae2fd]"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="hidden lg:block flex-1 max-w-md mx-4">
            <GlobalSearchBar />
          </div>

          <div className="flex items-center gap-4">
            <NotificationCenter />

            {projects.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-1.5 text-xs text-[#434655] dark:text-[#c2c6d6] hover:text-[#0b1c30] dark:hover:text-[#dae2fd] transition-colors focus:outline-none">
                    <span className="hidden sm:inline">Workspace:</span>
                    <span className="font-semibold text-[#0b1c30] dark:text-[#dae2fd]">{activeProject?.name || "—"}</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[180px]">
                  {projects.map((p) => (
                    <DropdownMenuItem
                      key={p.id}
                      onClick={() => setActiveProject(p)}
                      className={p.id === activeProject?.id ? "font-semibold text-blue-600 dark:text-blue-400" : ""}
                    >
                      {p.name}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => window.location.href = "/dashboard/settings"} className="text-blue-600 dark:text-blue-400">
                    <Plus className="w-3.5 h-3.5 mr-2" />
                    Create Project
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-2 text-xs text-[#434655] dark:text-[#c2c6d6]">
                <span className="hidden sm:inline">Workspace:</span>
                <span className="font-semibold text-[#0b1c30] dark:text-[#dae2fd]">—</span>
              </div>
            )}

            <div className="lg:hidden">
              <UserButton />
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <ProjectProvider activeProject={activeProject}>
            {children}
          </ProjectProvider>
        </main>
      </div>
    </div>
  );
}
