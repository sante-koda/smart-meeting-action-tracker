"use client";

import { createContext, useContext, ReactNode } from "react";

interface Project {
  id: string;
  name: string;
  role: string;
}

interface ProjectContextValue {
  activeProject: Project | null;
}

const ProjectContext = createContext<ProjectContextValue>({ activeProject: null });

export function ProjectProvider({ children, activeProject }: { children: ReactNode; activeProject: Project | null }) {
  return (
    <ProjectContext.Provider value={{ activeProject }}>
      {children}
    </ProjectContext.Provider>
  );
}

export function useActiveProject() {
  const ctx = useContext(ProjectContext);
  return ctx.activeProject;
}
