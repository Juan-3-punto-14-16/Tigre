import { createContext } from 'react';
import type { Student } from '../types';

export interface AuthContextValue {
  student: Student | null;
  isAuthenticated: boolean;
  login: (studentCode?: string) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue>({
  student: null,
  isAuthenticated: false,
  login: () => {},
  logout: () => {},
});
