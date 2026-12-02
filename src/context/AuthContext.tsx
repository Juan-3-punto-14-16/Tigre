import { useState, type ReactNode } from 'react';
import { mockStudent } from '../data/mockData';
import { findStudentByCode } from '../services/studentService';
import { supabase } from '../services/supabaseClient';
import type { Student } from '../types';
import { AuthContext, type LoginResult } from './authContextValue';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [student, setStudent] = useState<Student | null>(null);

  const login = async (studentCode?: string): Promise<LoginResult> => {
    const normalizedCode = String(studentCode ?? '').trim();
    if (!normalizedCode) {
      return { success: false, error: 'Ingresa tu código de estudiante.' };
    }

    if (!supabase) {
      setStudent({
        ...mockStudent,
        studentCode: normalizedCode,
      });
      setIsAuthenticated(true);
      return { success: true };
    }

    try {
      const dbStudent = await findStudentByCode(normalizedCode);
      if (!dbStudent) {
        setStudent(null);
        setIsAuthenticated(false);
        return { success: false, error: 'No se encontró ningún alumno con ese código.' };
      }

      setStudent(dbStudent);
      setIsAuthenticated(true);
      return { success: true };
    } catch (error) {
      console.error('[AuthContext] Error real de Supabase al consultar students:', error);
      setStudent(null);
      setIsAuthenticated(false);
      return {
        success: false,
        error: 'No se pudo validar el código en la base de datos.',
      };
    }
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
