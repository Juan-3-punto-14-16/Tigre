import { useState, type ReactNode } from 'react';
import { mockStudent } from '../data/mockData';
import type { Student } from '../types';
import { AuthContext } from './authContextValue';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [student, setStudent] = useState<Student | null>(null);

  const login = (studentCode?: string) => {
    const normalizedCode = studentCode?.trim();
    setStudent({
      ...mockStudent,
      studentCode: normalizedCode || mockStudent.studentCode,
    });
    setIsAuthenticated(true);
  };

  const logout = () => {
    setStudent(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider value={{ student, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
