"use client";

import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";

interface AuthContextValue {
  session: string | null;
  setSession: (token: string | null) => void;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  setSession: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('smat_access');
    }
    return null;
  });

  const setSession = useCallback((token: string | null) => {
    setSessionState(token);
    if (token) {
      localStorage.setItem("smat_access", token);
    } else {
      localStorage.removeItem("smat_access");
    }
  }, []);

  return (
    <AuthContext.Provider value={{ session, setSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
