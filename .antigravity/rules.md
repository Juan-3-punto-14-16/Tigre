# Reglas Persistentes del Proyecto — Cuenta 🐯

Sistema Escolar Universitario estilo UdeG / CUCEI.

## 1. Stack Tecnológico Obligatorio

- **Frontend Framework**: React + TypeScript + Vite
- **Estilos e Iconografía**: Tailwind CSS + `lucide-react`
- **Enrutamiento**: `react-router-dom` (configurado como SPA con `vercel.json` haciendo rewrite hacia `/index.html`)
- **Backend y Base de Datos (BaaS)**: Supabase (`@supabase/supabase-js`) con PostgreSQL
- **Variables de entorno**: Credenciales almacenadas en `.env.local` (ignorado en `.gitignore`)

## 2. Estándares de Código y Lenguaje

- **Idioma del código**: Todos los nombres de archivos, carpetas, variables, funciones, interfaces TypeScript y columnas de modelos deben escribirse en **inglés**.
- **Idioma de la interfaz**: Todos los textos visibles en la interfaz de usuario (UI) deben escribirse en **español**.
- **Arquitectura desacoplada**: Los componentes de UI (`src/components/`, `src/pages/`) **nunca** deben consultar la base de datos directamente; toda comunicación con datos externos debe pasar por `src/services/`.

## 3. Estructura de Carpetas (`src/`)

- `src/types/` — Interfaces estrictas en TypeScript para todas las entidades del sistema (`Student`, `Subject`, `Section`, `Enrollment`, `GradeRecord`, `Professor`, `Review`, `Debt`, `Workshop`, `CampusLocation`).
- `src/data/` — Datos simulados (`mockData.ts`) para desarrollo visual desacoplado.
- `src/services/` — Capa de acceso a datos desacoplada (cliente de Supabase y servicios por módulo).
- `src/context/` — Manejo de estado global (sesión del alumno y estado activo).
- `src/components/` — Componentes reutilizables de layout (`Header`, `SidebarMenu`, `Footer`) y componentes de dominio (`SubjectCard`, `ScheduleGrid`, etc.).
- `src/pages/` — Un componente de página por cada ruta principal (`LoginPage`, `HomePage`, `ScheduledSubjectsPage`, `CurriculumPage`, `RegistrationPage`, `GradesPage`, `ProfessorsPage`, `DebtsPage`, `WorkshopsPage`, `OrientationPage`).

## 4. Regla de Desarrollo por Fases

- **Fase 1 (UI + Datos Simulados)**: Construir el maquetado visual, navegación y flujos de interfaz utilizando únicamente `src/data/mockData.ts`, **sin conectar Supabase aún**.
- **Fases Siguientes (Integración Progresiva)**: Conectar progresivamente cada módulo a Supabase y PostgreSQL a través de `src/services/`, manteniendo intactos los contratos definidos en `src/types/`.
