import { createContext } from 'react';
import type { Student } from '../types';

export interface LoginResult {
  success: boolean;
  error?: string;
}

export interface AuthContextValue {
  student: Student | null;
  isAuthenticated: boolean;
  login: (studentCode?: string, password?: string) => Promise<LoginResult>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue>({
  student: null,
  isAuthenticated: false,
  login: async () => ({ success: false }),
  logout: () => {},
});
