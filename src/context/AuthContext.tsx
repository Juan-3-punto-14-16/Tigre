import { createContext, useContext, type ReactNode } from 'react';
import type { Student } from '../types';

export interface AuthContextValue {
  student: Student | null;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  student: null,
  isAuthenticated: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <AuthContext.Provider value={{ student: null, isAuthenticated: false }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
