# 🐯 Tigre — Sistema Escolar Universitario (CUCEI)

## Descripción general de la aplicación

**Tigre** es una aplicación web que funciona como un sistema de gestión centralizado para alumnos en la Universidad de Guadalajara, diseñada para la consulta de información académica como su horario, su próxima clase, adeudos y malla curricular, además de la información pertinente a las actividades particulares (servicio social, prácticas profesionales y talleres culturales); así como gestionar la inscripción de materias del semestre, orientación educativa y retroalimentación sobre profesores.

---

## 🎯 Problema o necesidad que resuelve

La aplicación busca resolver el problema de no tener una aplicación eficiente que funcione correctamente al momento de consultar datos relevantes para el alumno, como lo son el horario, la oferta académica, conocer su estatus, entre otros servicios ya mencionados.

---

## 👥 Integrantes del equipo y rol de cada uno

| Integrante | Rol y responsabilidades en el proyecto |
| :--- | :--- |
| **Brandon Moisés** | Desarrollo de la vista de **Inicio**, módulo de **Adeudos**, y configuración e integración completa de la base de datos en **Supabase**. |
| **Raquel Estefanía** | Desarrollo de los módulos de **Calificaciones**, **Profesores** (sistema de reseñas y evaluaciones) y e **Inicio de sesión**. |
| **Diego Eduardo** | Desarrollo del módulo **Ver materias (Materias agendadas, Malla curricular)**, y **despliegue en Vercel**. |
| **Juan Pablo** | Creación inicial del **repositorio**, **estructura base** del proyecto y desarrollo del módulo de **Registro de materias** y **Módulo de orientación**. |

---

## 🛠️ Tecnologías utilizadas

### Frontend
* **React + TypeScript:** Construcción de la interfaz modular basada en componentes tipados.
* **Vite:** Entorno de desarrollo rápido y empaquetado optimizado para producción.
* **Tailwind CSS:** Estilizado responsivo con paleta institucional cálida y diseño adaptable a escritorio y móvil.
* **React Router DOM:** Enrutamiento dinámico entre las vistas del portal escolar y protección de rutas autenticadas.
* **Lucide React:** Biblioteca de iconografía limpia y consistente para navegación, tarjetas y alertas.

### Backend y Base de Datos
* **Supabase (PostgreSQL):** Persistencia en la nube en tiempo real para estudiantes, materias, secciones, inscripciones, calificaciones, adeudos, talleres, reseñas de profesores y ubicaciones del campus.
* **Funciones RPC y Políticas RLS:** Transacciones atómicas en PostgreSQL para control de cupos concurrentes y seguridad a nivel de fila.

### Seguridad, Control de Versiones y Despliegue
* **Git & GitHub:** Flujo colaborativo mediante ramas independientes por integrante y revisión de cambios.
* **Vercel:** Despliegue continuo (*CI/CD*) conectado al repositorio principal.

---

## 🤖 Herramientas de IA utilizadas

1. **Google Gemini:** Utilizado como asistente estratégico de arquitectura, guía técnica del proyecto y generación estructurada de *prompts* (*Prompt Engineering*).
2. **Antigravity IDE:** Utilizado como entorno de desarrollo asistido por IA encargado de la creación, refactorización e implementación directa del código fuente y componentes de la aplicación.

---

## 💡 Resumen de cómo se usó la IA y prompts principales

### Flujo de trabajo con IA
El desarrollo del proyecto siguió un ciclo iterativo de cuatro etapas:
1. **Definición de requerimientos:** El equipo planteaba la funcionalidad, vista o regla de negocio que necesitaba construir o corregir.
2. **Ingeniería de prompts con Gemini:** Se le describía a Gemini el objetivo y el contexto del proyecto para que redactara un *prompt* técnico, estructurado y preciso.
3. **Generación e implementación en Antigravity:** Ese *prompt* se enviaba directamente a Antigravity, que leía las reglas del proyecto (`.antigravity/rules.md`), creaba los componentes en React/TypeScript y conectaba las consultas con Supabase.
4. **Validación y refinamiento:** El equipo probaba cada módulo con datos reales en la nube, reportando ajustes de sincronización o interfaz para iterar nuevamente.

### Ejemplos de prompts utilizados
* **Sincronización de módulos con Supabase:**
  > *"Lee `.antigravity/rules.md`, `src/types/index.ts`, `src/services/supabaseClient.ts` y `src/pages/ScheduledSubjectsPage.tsx`. Elimina el uso de datos simulados de `mockData.ts` y consulta en tiempo real la tabla `enrollments` de Supabase filtrada por el estudiante autenticado (`student.id`), extrayendo dinámicamente todos los ciclos escolares disponibles."*
* **Reglas de negocio en evaluación docente:**
  > *"Corrige las reglas de negocio en el módulo de Profesores: muestra la etiqueta `Ciclo actual` únicamente si el alumno tiene materias `En curso` en el ciclo vigente con ese docente, y habilita el botón `Evaluar` y el selector de reseñas exclusivamente para materias con estado `Cursada` pendientes de evaluar."*
* **Normalización y filtrado dinámico en Orientación:**
  > *"Actualiza el servicio de Orientación para filtrar dinámicamente la coordinación de carrera según la licenciatura del alumno autenticado y mostrar de forma independiente los auditorios y ubicaciones clave del campus sincronizados con el croquis interactivo."*

---

## Funcionalidades principales

## ✨ Funcionalidades principales

### 🔐 Inicio de sesión
* **Autenticación mediante código y contraseña:** Solicita el código de estudiante y su clave de acceso para validar la identidad del alumno.
* **Apertura de sesión y redirección:** Al presionar "Iniciar Sesión", establece la sesión del estudiante en el contexto global de la aplicación y redirige automáticamente a la página de Inicio con sus datos académicos cargados.

### 🧭 Barra superior
* **Control de navegación lateral:** Integra el botón de menú desplegable en el extremo izquierdo para abrir o cerrar la barra lateral de módulos desde cualquier vista del sistema.
* **Identificación permanente del estudiante:** Muestra de forma continua el nombre completo del alumno autenticado, su carrera y el semestre en curso.
* **Centro de notificaciones:** Incluye un icono de campana con indicador visual de avisos pendientes para consultar alertas académicas e institucionales recientes sin abandonar la pantalla actual.
* **Tarjeta desplegable de perfil:** Al seleccionar el avatar de Tigre, despliega un menú flotante con el código universitario y campus, junto con dos indicadores rápidos de Promedio y Créditos completados.
* **Accesos de sesión rápida:** Incorpora un enlace directo a "Mi horario de hoy" y la opción "Cerrar sesión" para finalizar la sesión activa y regresar a la pantalla de acceso.

### 🏠 Inicio
* **Indicadores clave:** Cuatro tarjetas superiores calculadas a partir de los registros de la base de datos:
  * **Materias inscritas:** Conteo dinámico de asignaturas activas en el ciclo actual.
  * **Créditos en curso:** Suma automática de créditos correspondientes a la carga vigente.
  * **Promedio general:** Promedio acumulado y total de asignaturas evaluadas en el historial.
  * **Estado de adeudos:** Indicador que informa si el alumno está al corriente o si tiene órdenes de pago pendientes/vencidas.
* **Visor interactivo de clases por día:** Detecta automáticamente la fecha y el día de la semana actual para mostrar únicamente las clases del día con materia, horario, docente y aula, e incluye un selector rápido (Lun a Sáb) para revisar la agenda diaria sin salir del inicio.
* **Panel de Accesos Rápidos:** Ocho tarjetas de navegación directa hacia todos los módulos operativos de la plataforma.
* **Tarjeta motivacional diaria:** Presenta un saludo personalizado con el nombre del estudiante acompañado de un meme.

### 📅 Materias agendadas
* **Resumen de carga por ciclo:** Muestra en la cabecera el periodo escolar activo, el conteo exacto de asignaturas registradas y la suma total de créditos inscritos.
* **Consulta dinámica de semestres pasados:** Mediante el botón "Consultar semestres pasados", despliega los ciclos escolares registrados en el historial del estudiante para inspeccionar horarios y cargas de periodos anteriores.
* **Parrilla de horario semanal:** Distribuye automáticamente las sesiones de Lunes a Sábado en bloques de dos horas (07:00 a 19:00), mostrando en cada celda el nombre de la materia, clave, sección y aula o laboratorio asignado.
* **Detalle de secciones inscritas:** Presenta en la parte inferior una tarjeta por cada asignatura del ciclo seleccionado con su clave, sección, NRC, departamento, créditos, docente titular, días y horarios, ubicación física, disponibilidad de cupos y etiqueta de estatus (Inscrita o Cursada).

### 🗺️ Malla Curricular
* **Encabezado contextual y progreso de créditos:** Identifica automáticamente el plan de estudios del centro universitario del alumno y muestra el conteo de créditos acumulados respecto al total exigido para egresar.
* **Controles de zoom y vista ampliada:** Integra botones interactivos para acercar, alejar, visualizar el porcentaje de escala actual, restablecer la vista al 100% o abrir la malla curricular en una pestaña nueva para consultarla a pantalla completa.
* **Malla curricular académica completa:** Presenta la trayectoria oficial distribuida en n semestres, detallando por cada materia su clave, nombre, horas totales, créditos, seriación o prerrequisitos, así como los hitos institucionales en la fila inferior (Capacitación, Actividades, Servicio Social y Prácticas Profesionales).
* **Simbología por área de formación:** Incluye una leyenda inferior codificada por colores para diferenciar rápidamente las unidades de aprendizaje de Básica Común, Básica Particular Obligatoria, Especializante Obligatoria, Proyectos Modulares / Talleres y Optativas / Seminarios.

### 📝 Registro de Materias
* **Encabezado y contadores de carga vigente:** Presenta el periodo de inscripción activo acompañado del total de asignaturas confirmadas y créditos inscritos acumulados.
* **Pestañas de vista y filtros combinados:** Permite alternar entre la "Oferta académica" completa y el listado de materias "Registradas para el siguiente semestre", integrando un buscador instantáneo (por clave, nombre de materia, NRC o docente), un selector por departamento y una casilla para filtrar únicamente grupos "Con cupo".
* **Tarjetas de secciones con validación:** Despliega la información completa de cada grupo (NRC, sección, docente, aula, horario y disponibilidad de lugares); distingue visualmente las materias ya inscritas de las disponibles y previene traslapes de horario o duplicidad con materias ya cursadas.
* **Panel de preselección y confirmación transaccional:** Agrupa en la "Preselección actual" las secciones elegidas calculando el subtotal de créditos antes de confirmar; al pulsar "Confirmar registro para el siguiente semestre", registra la inscripción, crea el registro en calificaciones y descuenta el cupo de forma segura ante accesos simultáneos.
* **Gestión de bajas con liberación inmediata de cupo:** Tanto en las tarjetas del catálogo como en el resumen inferior "Estas son las materias que cursarás el siguiente semestre", incorpora el botón "Dar de baja" para cancelar una inscripción activa y restaurar al instante el lugar disponible en la sección.

### 🎓 Calificaciones
* **Filtro dinámico por ciclo escolar:** Permite visualizar el historial completo o aislar un ciclo específico mediante el selector superior.
* **Tarjetas de métricas académicas (KPIs):** Calcula automáticamente en la parte superior el promedio general, el promedio del último ciclo concluido, el avance de créditos acumulados y el conteo de materias en curso.
* **Agrupación cronológica por periodo:** Organiza las asignaturas en bloques independientes ordenados del ciclo más reciente al más antiguo, mostrando por cada bloque el total de materias, suma de créditos, estatus (Actual / En curso) o el promedio semestral calculado.
* **Tabla detallada de evaluaciones:** Desglosa por cada unidad de aprendizaje su clave, nombre, sección, docente titular, créditos, modalidad de evaluación (Ordinario), calificación numérica o cuando aún está pendiente de cierre, y etiqueta visual de estado (En curso, Aprobada, Reprobada, etc).

### 👨‍🏫 Profesores
* **Filtros por periodo y relación académica:** Permite alternar entre el directorio completo del campus (Todos), los docentes del periodo vigente, ciclos anteriores o únicamente los profesores con los que el estudiante tiene historial.
* **Buscador multicriterio en tiempo real:** Filtra el catálogo al instante por nombre del docente, departamento académico, clave de asignatura o nombre de la materia.
* **Tarjetas de perfil docente e historial del alumno:** Presenta el departamento, calificación promedio, total de reseñas, materias impartidas e insignias contextuales vinculadas a las inscripciones reales del alumno (Tu docente, Ciclo actual, el distintivo azul En curso en las materias del periodo vigente, y el distintivo verde Cursada en las asignaturas ya concluidas).
* **Historial de reseñas estudiantiles:** Muestra las evaluaciones recientes de la comunidad con puntuación en estrellas, nivel de dificultad (1/5 a 5/5), indicador de recomendación, fecha y la etiqueta "Tu reseña" para identificar opiniones propias.
* **Panel de evaluación con reglas de integridad:** Habilita la captura de calificación, dificultad, comentario y recomendación (¿Volverías a cursar con este profesor?) exclusivamente cuando el estudiante tiene materias en estado Cursada pendientes de reseñar (máximo una evaluación por profesor y materia), bloqueando el botón Evaluar y el formulario en caso contrario y actualizando el promedio general al instante al guardar.

### 💳 Adeudos
* **Indicador global de saldo:** Muestra en la cabecera el resumen inmediato de la situación financiera del alumno junto con el monto total pendiente por cubrir.
* **Validación de estatus y habilitación de trámites:** Presenta una tarjeta central que confirma cuando el estudiante se encuentra al corriente en su centro universitario, notificándole que está habilitado sin restricciones administrativas para inscribir materias, solicitar constancias y realizar trámites escolares, o mostrando el desglose de cargos por liquidar cuando existen adeudos activos.
* **Historial de pagos recientes registrados:** Enlista los movimientos ya cubiertos por el estudiante (aportaciones semestrales, reposición de credencial, multas de biblioteca y material de laboratorio), detallando el concepto, ciclo escolar, código de referencia institucional, fecha, importe en MXN y la etiqueta de confirmación Pagado.

### 🏅 Actividades
* **Accesos institucionales en el menú lateral (Actividades):** Despliega enlaces externos hacia las plataformas oficiales de Servicio social, Prácticas profesionales y Bolsa de trabajo, además del acceso directo al módulo interno de Talleres.
* **Resumen de participación y créditos extra:** Muestra en la cabecera el conteo actualizado de talleres inscritos del estudiante y el total de créditos complementarios acumulados.
* **Gestión de talleres inscritos:** Agrupa en la parte superior los talleres en las que el alumno ya está registrado, detallando su categoría, etiqueta Inscrito, valor en créditos, instructor, horario, ubicación dentro del campus, disponibilidad de lugares y el botón "Darse de baja" para cancelar la inscripción y liberar el cupo en tiempo real.
* **Catálogo de talleres disponibles con filtro por categoría:** Presenta la oferta abierta filtrable por área (Todos, Tecnología, Académico, Deportes y Cultura), mostrando descripción, horarios, sedes, cupos disponibles y el botón "Inscribirse" para registrar nuevos talleres al instante.

### 🧭 Orientación
* **Encabezado contextual del estudiante:** Identifica automáticamente el centro universitario y la licenciatura del alumno autenticado para personalizar tanto el directorio interno como el mapa de la red universitaria.
* **Directorio de ubicaciones clave del campus:** Lista las oficinas de atención, servicios escolares, laboratorios, auditorios y la coordinación de carrera del alumno, indicando módulo, categoría, nivel y trámites disponibles.
* **Croquis rápido interactivo del campus:** Representa la distribución interna de los módulos del Centro Universitario respecto a su Avenida Principal, sincronizando la selección entre las tarjetas del directorio y los pines del mapa para resaltar el edificio elegido y desplegar su ficha de detalle.
* **Mapa interactivo de Centros Universitarios UdeG (ZMG):** Ubica geográficamente los ocho centros universitarios del Área Metropolitana de Guadalajara (CUCEI, CUCEA, CUCS, CUCSH, CUAAD, CUCBA, CUTonalá y CUTlajomulco) junto con sus vialidades principales, distinguiendo visualmente el campus del estudiante (Tu campus).
* **Selector rápido y ficha técnica por sede:** Permite alternar entre cualquier centro universitario desde los pines del mapa o los botones inferiores para consultar su nombre oficial, dirección exacta y enfoque académico.

---

## 📁 Estructura del proyecto

```text
Tigre/
├── .antigravity/
│   └── rules.md                  # Reglas de arquitectura, estilo y convenciones para IA
├── public/
│   ├── images/
│   │   ├── malla-biomedica.svg
│   │   ├── malla-civil.svg
│   │   ├── malla-electronica.svg
│   │   ├── malla-fisica.svg
│   │   ├── malla-info.svg        # Retícula curricular de Ingeniería Informática
│   │   ├── malla-matematicas.svg
│   │   └── malla-quimica.svg
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── assets/                   # Recursos gráficos e ilustraciones de la aplicación
│   ├── components/               # Componentes reutilizables (Header, SidebarMenu, tarjetas)
│   ├── context/                  # Contexto global de autenticación y sesión (AuthContext)
│   ├── data/                     # Constantes de ciclos, catálogos y definiciones base
│   ├── pages/                    # Vistas principales de cada módulo del sistema
│   ├── services/                 # Capa de servicios y consultas a Supabase
│   ├── types/                    # Interfaces y tipos TypeScript del dominio académico
│   ├── App.css
│   ├── App.tsx                   # Configuración de rutas y estructura principal
│   ├── index.css
│   └── main.tsx                  # Punto de entrada de la aplicación React
├── supabase/
│   └── schema.sql                # Esquema relacional, funciones RPC y datos iniciales
├── .env.local                    # Variables de entorno locales (no versionado)
├── .gitignore
├── .oxlintrc.json
├── index.html
├── package.json
├── package-lock.json
├── README.md
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
├── vercel.json                   # Configuración de rutas SPA para despliegue en Vercel
└── vite.config.ts
```

---

## 🚀 Instrucciones para instalar y ejecutar

### 1. Clonar el repositorio
```bash
git clone [https://github.com/Juan-3-punto-14-16/Tigre.git](https://github.com/Juan-3-punto-14-16/Tigre.git)
cd Tigre
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar variables de entorno
Crea un archivo `.env.local` en la raíz del proyecto con las credenciales de tu instancia de **Supabase**:
```env
VITE_SUPABASE_URL=tu_url_de_supabase
VITE_SUPABASE_ANON_KEY=tu_clave_anon_de_supabase
```

### 4. Ejecutar en entorno de desarrollo
```bash
npm run dev
```
La aplicación estará disponible localmente en `http://localhost:5173`.

### 5. Compilar para producción (opcional)
```bash
npm run build
npm run preview
```

---

## 📸 Enlaces a evidencias

* **Aplicación desplegada:** [Abrir aplicación en Vercel](https://tigre-fawn.vercel.app/login)
* **Video de evidencia:** [Ver demostración en YouTube](https://youtu.be/Ry5ZI0WUqV8)

---

## 💭 Conclusiones del equipo

* **Brandon Moisés:**
  > *"Con esta actividad aprendí a usar aun mejor la IA para el desarrollo de páginas web, si bien, no es muy complicado si es bastante tardado el desarrollo de una página web y más si es que se tienen muchas cosas repetitivas, así como el uso de los documentos CSS que a mi parecer son los más tediosos, pero no dejan de ser muy importantes en el producto final."*

* **Raquel Estefanía:**
  > *"*Realizar esta actividad me enseñó a usar nuevas herramientas, como lo fue antigravity, la cual yo desconocía totalmente, y me dejó claro que hoy en día la IA sí que puede “hacerle el trabajo” a los programadores. Sin embargo, también me queda claro que las tecnologías no reemplazan la inteligencia humana, y que no se puede dejar todo el trabajo a alguien que no es humano. Es por eso la importancia de haber recorrido todas las actividades anteriores, saber que es lo que hacemos, que ocurre en cada archivo y si es necesario, meter mano nosotros para resolver un problema de la IA si se amensa. 
Me gustó mucho haber usado github, creo que este semestre es donde más he utilizado esta herramienta y de no saber nada, estuvo muy bien haber hecho trabajos en equipo y experimentar lo que podría pasar en una empresa donde todos trabajan cosas más robustas y al final se unen para lograr el proyecto.
*"*

* **Diego Eduardo:**
  > *"Esta actividad demuestra que en efecto, la IA está tomando un lugar importante dentro de la programación web. Sin embargo, también demuestra que una parte importante es el saber cómo usarla, pues darle solo prompts sin revisar ni mantener ningún tipo de cuidado podría hacer que la aplicación web termine volviéndose muy costosa de mantener, por lo que ahora entiendo mejor el significado de “vibe-coding”. Algo que me gustó es que de cierta manera usamos todas las tecnologías que aprendimos en el semestre para hacerla, lo cuál hace que se sienta como un proyecto bastante grande."*

* **Juan Pablo:**
  > *"Me queda claro que la IA es una herramienta bastante poderosa, sin embargo, un gran poder conlleva una gran responsabilidad, y como la IA no tiene conciencia, nosotros debemos tomar esa responsabilidad para guiar ese poder."*