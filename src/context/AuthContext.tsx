import { useState, type ReactNode } from 'react';
import { authenticateStudent } from '../services/studentService';
import { supabase } from '../services/supabaseClient';
import type { Student } from '../types';
import { AuthContext, type LoginResult } from './authContextValue';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [student, setStudent] = useState<Student | null>(null);

  const login = async (studentCode?: string, password?: string): Promise<LoginResult> => {
    const normalizedCode = String(studentCode ?? '').trim();
    const rawPassword = String(password ?? '');

    if (!normalizedCode) {
      return { success: false, error: 'Ingresa tu código de estudiante.' };
    }

    if (!rawPassword) {
      return { success: false, error: 'Ingresa tu contraseña.' };
    }

    if (!supabase) {
      setStudent(null);
      setIsAuthenticated(false);
      return {
        success: false,
        error: 'No hay conexión configurada con Supabase.',
      };
    }

    try {
      const dbStudent = await authenticateStudent(normalizedCode, rawPassword);
      if (!dbStudent) {
        setStudent(null);
        setIsAuthenticated(false);
        return { success: false, error: 'Código o contraseña incorrectos' };
      }

      setStudent(dbStudent);
      setIsAuthenticated(true);
      return { success: true };
    } catch (error) {
      console.error('[AuthContext] Error real de Supabase al autenticar alumno:', error);
      setStudent(null);
      setIsAuthenticated(false);
      return {
        success: false,
        error: 'No se pudo validar tus credenciales en la base de datos.',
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
