# Contrato Técnico y Documental de Integración — Sistema Unificado FIS-EPN

**Asignatura:** Ingeniería de Software I (`ICCD512 - GR1CC`, Periodo `2026-B`)  
**Institución:** Escuela Politécnica Nacional (EPN) — Facultad de Ingeniería de Sistemas (FIS)  
**Versión:** `1.0.0` | **Fecha:** `2026-12-28`  
**Alcance:** Obligatorio para los **7 grupos** que integran el sistema web unificado de la FIS.

---

## 1. Propósito y Registro Oficial de Módulos

Cada equipo mantiene su **repositorio independiente en GitHub** (para preservar commits, Pull Requests y evaluación individual). Al final del periodo, los 7 módulos se integran dentro de un único **Repositorio Hub/Shell** (`SGA-FIS-Integracion`) usando **Git Submodules**, un solo servidor **Express 5**, una sola base de datos **PostgreSQL 18** multi-esquema, un único inicio de sesión **JWT** y un único diseño visual basado en la referencia del **Grupo 2** (`epn_fis.css`).

| Grupo | Módulo / Dominio | Esquema BD | Prefijo API | Ruta Frontend | Repositorio Independiente |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Grupo 1** | Tutorías Académicas EPN | `grupo1` | `/api/v1/grupo-1` | `/modulos/grupo-1/` | https://github.com/Carolay28/tutorias-academicas-epn.git |
| **Grupo 2** | Reservas de Laboratorios y Salas de Estudio | `grupo2` | `/api/v1/grupo-2` | `/modulos/grupo-2/` | https://github.com/ricardeinzz/Grupo2-Laboratorios-Salas |
| **Grupo 3** | Préstamo de Equipos Audiovisuales | `grupo3` | `/api/v1/grupo-3` | `/modulos/grupo-3/` | https://github.com/DAM12CODS/Prestamo-de-Equipos-Audiovisuales |
| **Grupo 4** | SGA-EPN (Ayudantías de Cátedra y Pares) | `grupo4` | `/api/v1/grupo-4` | `/modulos/grupo-4/` | https://github.com/jairdavid06/SGA-EPN-Grupo4 |
| **Grupo 5** | Sistema de Turnos de Secretaría | `grupo5` | `/api/v1/grupo-5` | `/modulos/grupo-5/` | https://github.com/venuzBG/sistema_turnos_secretaria |
| **Grupo 6** | Reservas de Canchas | `grupo6` | `/api/v1/grupo-6` | `/modulos/grupo-6/` | https://github.com/Joe-575/epn-iccd512-grupo6-canchas |
| **Grupo 7** | Citas de Bienestar Estudiantil | `grupo7` | `/api/v1/grupo-7` | `/modulos/grupo-7/` | https://github.com/KineticBlaze23/citas_bienestar_estudiantil_G7 |

---

## 2. Stack Tecnológico Estándar (Base Grupo 4)

Todos los grupos deben acoplarse al siguiente stack para garantizar compatibilidad en el Hub:

| Capa | Tecnología Obligatoria | Notas de Compatibilidad |
| :--- | :--- | :--- |
| **Entorno de ejecución** | `Node.js 24 LTS` o superior | Usar módulos ES (`"type": "module"` en `package.json`) |
| **Framework Backend** | `Express 5` (`^5.3.0`) | Exportar un `Router` desde `backend/src/routes/index.js` |
| **Base de Datos** | `PostgreSQL 18` | Un esquema aislado por grupo (`grupo1`..`grupo7`) |
| **Driver de BD** | `pg` (`node-postgres`, `^8.23.1`) | Consultas parametrizadas (`$1, $2...`) usando el `pool` inyectado |
| **Frontend** | `HTML5`, `CSS3`, `JavaScript` puro | Sin bundlers obligatorios; consume `/shared/css/epn_fis.css` y `/shared/js/*` |
| **Documentación** | `Quarto` (`.qmd` → PDF) | Validado automáticamente con `.github/workflows/docs-check.yml` |
| **Control de versiones** | Git + GitHub (`GitFlow` simplificado) | Ramas `main`, `develop` y `feature/<tarea>-<rol>` |

> **Nota para grupos que migran desde otro stack** (Django, Flask, Spring, PHP, etc.): no es necesario rehacer el diseño de dominio ni los diagramas. Basta con reimplementar la capa `backend/src/` en Express 5 (respetando la estructura MVC de la Sección 4), adaptar los scripts SQL al esquema `grupoX` y acoplar las vistas HTML al shell compartido.

---

## 3. Estructura Obligatoria de Cada Repositorio

Para que el Hub pueda montar automáticamente cada módulo como `git submodule`, la raíz del repositorio de cada grupo debe respetar esta estructura mínima:

```text
repo-grupo-X/
├── .github/
│   └── workflows/
│       └── docs-check.yml        # Obligatorio: copia del workflow de Quarto (Sección 8)
├── backend/
│   ├── package.json              # "type": "module" (para pruebas standalone)
│   ├── .env.example              # Sin credenciales reales (.env siempre en .gitignore)
│   └── src/
│       ├── config/               # Solo para ejecución standalone del grupo
│       ├── controllers/          # Reciben req/res, invocan services, responden JSON
│       ├── models/               # Consultas SQL parametrizadas sobre esquema grupoX
│       ├── routes/
│       │   └── index.js          # Punto de montaje obligatorio (export default createModuleRouter)
│       ├── services/             # Reglas de negocio y validaciones (HTTP 409 en conflictos)
│       ├── app.js                # Solo para ejecución standalone
│       └── server.js             # Solo para ejecución standalone
├── database/
│   ├── 01_schema.sql             # Idempotente: CREATE SCHEMA IF NOT EXISTS grupoX + tablas
│   └── 02_seed.sql               # Idempotente: datos de prueba iniciales
├── frontend/
│   ├── module.meta.json          # Metadatos y menú del módulo por rol (Sección 6)
│   ├── views/                    # Vistas HTML5 que cargan el shell compartido
│   ├── styles/
│   │   └── module.css            # Estilos encapsulados bajo .mod-grupoX
│   └── scripts/                  # JS que consume /api/v1/grupo-X mediante AuthClient.apiFetch
├── docs/
│   ├── semana-09/                # Acta de Constitución (.qmd)
│   ├── semana-11/                # Cronograma WBS y Matriz de Riesgos (.qmd)
│   ├── semana-12/                # SRS — ISO/IEC/IEEE 29148 (.qmd)
│   ├── semana-14/                # Arquitectura e Integración — ISO/IEC/IEEE 42010 (.qmd)
│   └── semana-16/                # Pruebas V&V y Manual de Usuario — ISO/IEC/IEEE 29119 (.qmd)
├── .gitignore
└── README.md
```

---

## 4. Contrato de Backend (Express 5 + MVC)

El Hub **no ejecuta** el `server.js` de cada grupo; importa `backend/src/routes/index.js` y monta su `Router` bajo `/api/v1/grupo-X`.

### 4.1 Firma obligatoria de `backend/src/routes/index.js`

```js
import { Router } from 'express';
import { createEjemploController } from '../controllers/ejemplo.controller.js';

/**
 * Fábrica obligatoria del router del módulo.
 * @param {object} ctx
 * @param {import('pg').Pool} ctx.pool   Pool compartido hacia PostgreSQL 18 (sga_fis_epn)
 * @param {object} ctx.auth              Middlewares centrales de autenticación/RBAC
 */
export default function createModuleRouter({ pool, auth }) {
  const router = Router();
  const ejemploCtrl = createEjemploController(pool);

  // Endpoint de verificación obligatorio para pruebas smoke del Hub
  router.get('/health', (req, res) => {
    res.json({ modulo: 'grupo-X', ok: true });
  });

  // Ejemplo protegido con rol global
  router.get(
    '/items',
    auth.requireAuth,
    auth.requireRole('ESTUDIANTE', 'DOCENTE', 'GESTOR', 'ADMIN'),
    ejemploCtrl.listar
  );

  // Ejemplo protegido con permiso específico de módulo (sub-rol)
  router.post(
    '/sesiones',
    auth.requireAuth,
    auth.requireModulePermission('grupo-4', 'AYUDANTE_CATEDRA'),
    ejemploCtrl.crear
  );

  return router;
}
```

### 4.2 Convención de códigos HTTP y errores JSON

| Caso | Código HTTP | Formato JSON esperado |
| :--- | :---: | :--- |
| Consulta / acción exitosa | `200 OK` | `{ "data": ... }` o arreglo/objeto documentado |
| Recurso creado | `201 Created` | `{ "data": { "id": ... } }` |
| Error de validación de entrada | `400 Bad Request` | `{ "error": "Mensaje claro", "detalles": [...] }` |
| Falta JWT o token expirado | `401 Unauthorized` | `{ "error": "No autenticado" }` |
| Rol o permiso insuficiente | `403 Forbidden` | `{ "error": "Acceso denegado" }` |
| Recurso inexistente | `404 Not Found` | `{ "error": "Recurso no encontrado" }` |
| Conflicto de negocio (cruce horario, duplicado, aforo lleno) | `409 Conflict` | `{ "error": "Motivo exacto del conflicto" }` |
| Error interno no controlado | `500 Internal Server Error` | `{ "error": "Error interno del servidor" }` |

### 4.3 Reglas de aislamiento

- **No** levantar puertos adicionales desde `routes/index.js`.
- **No** leer `process.env.DB_*` ni crear un nuevo `new Pool(...)` dentro de los controladores/modelos cuando corre en el Hub; recibir siempre `pool` por parámetro.
- **No** implementar endpoints de `/login` ni `/registro` propios dentro de `/api/v1/grupo-X`.

---

## 5. Contrato de Base de Datos (PostgreSQL 18 Multi-Esquema)

Existirá una única base de datos institucional llamada `sga_fis_epn`.

### 5.1 Esquema central `core` (administrado por Coordinación)

```sql
CREATE SCHEMA IF NOT EXISTS core;

CREATE TABLE IF NOT EXISTS core.usuarios (
  id              SERIAL PRIMARY KEY,
  correo          VARCHAR(120) UNIQUE NOT NULL,
  nombre_completo VARCHAR(150) NOT NULL,
  password_hash   TEXT NOT NULL,
  activo          BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS core.roles (
  id          SERIAL PRIMARY KEY,
  codigo      VARCHAR(30) UNIQUE NOT NULL, -- ESTUDIANTE | DOCENTE | GESTOR | ADMIN
  descripcion VARCHAR(200) NOT NULL
);

CREATE TABLE IF NOT EXISTS core.usuario_roles (
  usuario_id  INTEGER NOT NULL REFERENCES core.usuarios(id) ON DELETE CASCADE,
  rol_id      INTEGER NOT NULL REFERENCES core.roles(id) ON DELETE CASCADE,
  PRIMARY KEY (usuario_id, rol_id)
);

CREATE TABLE IF NOT EXISTS core.permisos_modulo (
  id          SERIAL PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES core.usuarios(id) ON DELETE CASCADE,
  modulo      VARCHAR(20) NOT NULL,   -- ej: 'grupo-4'
  permiso     VARCHAR(50) NOT NULL,   -- ej: 'AYUDANTE_CATEDRA', 'SECRETARIA'
  activo      BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (usuario_id, modulo, permiso)
);
```

### 5.2 Reglas para los esquemas `grupo1` .. `grupo7`

1. Iniciar `database/01_schema.sql` con `CREATE SCHEMA IF NOT EXISTS grupoX;` (sin espacios ni guiones).
2. Calificar **todas** las tablas, índices y consultas SQL con el esquema (`grupo4.sesiones`, `grupo2.reservas`, etc.). Nunca escribir tablas en el esquema `public`.
3. Toda referencia a un usuario autenticado debe usar clave foránea a `core.usuarios(id)`:
   ```sql
   usuario_id INTEGER NOT NULL REFERENCES core.usuarios(id) ON DELETE RESTRICT
   ```
4. **Prohibido** hacer `JOIN` o definir claves foráneas directas entre esquemas de distintos grupos sin aprobación previa de coordinación.
5. **No** almacenar contraseñas (`password_hash`) ni tablas de usuarios duplicadas en `grupoX`.
6. Los scripts `01_schema.sql` y `02_seed.sql` deben ser **idempotentes** (`IF NOT EXISTS`, `ON CONFLICT DO NOTHING`) para poder re-ejecutarse al integrar cada hito.

---

## 6. Autenticación Centralizada (JWT) y RBAC Híbrido

### 6.1 Roles globales base (`core.roles`)

| Código Global | Descripción | Equivalencia de Referencia |
| :--- | :--- | :--- |
| `ESTUDIANTE` | Consulta, reserva, solicita o se inscribe en servicios | `Estudiante` (Grupo 2 y Grupo 4) |
| `DOCENTE` | Profesores que emiten avales, solicitan espacios o supervisan | `Profesor` (Grupo 2) |
| `GESTOR` | Personal encargado, ayudantes habilitados o gestores de módulo | `PersonalEncargado` (G2) / `Ayudante` (G4) |
| `ADMIN` | Coordinación y administración global del sistema | `Administrador` (Grupo 4 / Hub) |

Si un grupo requiere un rol más fino (ej. `AYUDANTE_CATEDRA`, `PSICOLOGO`, `SECRETARIA`, `OPERADOR_AUDIOVISUAL`), **no se agrega un rol global**: se registra en `core.permisos_modulo` con el código del módulo (`grupo-X`).

### 6.2 Endpoints centrales de autenticación (provistos por el Hub)

- `POST /api/v1/auth/register` — Registro público (asigna rol `ESTUDIANTE`).
- `POST /api/v1/auth/login` — Valida credenciales y retorna `{ token, user }`.
- `GET /api/v1/auth/me` — Devuelve el perfil y permisos vigentes del usuario autenticado.
- `POST /api/v1/auth/logout` — Cierra sesión en cliente (limpieza de token).

### 6.3 Estructura estándar del payload JWT (`exp`: `2h`)

```json
{
  "sub": 42,
  "correo": "estudiante@epn.edu.ec",
  "nombre": "Ana Pérez",
  "roles": ["ESTUDIANTE"],
  "permisos": {
    "grupo-4": ["AYUDANTE_CATEDRA"]
  },
  "iat": 1766970000,
  "exp": 1766977200
}
```

### 6.4 Middlewares inyectados (`ctx.auth`)

- `auth.requireAuth`: verifica `Authorization: Bearer <token>` y coloca `req.user` (`{ id, correo, nombre, roles, permisos }`).
- `auth.requireRole(...roles)`: exige que el usuario tenga al menos uno de los roles globales indicados (`403` si no cumple).
- `auth.requireModulePermission(modulo, permiso)`: permite acceso a `ADMIN` o a quien tenga ese permiso activo en `req.user.permisos[modulo]`.

---

## 7. Contrato de Frontend (Shell Compartido basado en Grupo 2)

El portal adopta la identidad visual del **Grupo 2** (`epn_fis.css`, barra de utilidades, header institucional, rail lateral colapsable, glass drawer, tema claro/oscuro y escala tipográfica `A+`/`A-`).

### 7.1 Assets compartidos provistos por el Hub (`/shared/...`)

- `/shared/css/epn_fis.css` — Tokens de color (`--epn-navy`, `--epn-blue`, `--epn-gold`, `--epn-crimson`, `--surface`, `--ink`, etc.), `[data-theme="dark"]`, `--font-scale`, tarjetas, tablas, formularios, badges y alertas `.flash`.
- `/shared/js/auth-client.js` — Expone `window.AuthClient`:
  - `AuthClient.getToken()` / `AuthClient.getUser()`
  - `AuthClient.apiFetch(url, options)` (adjunta automáticamente `Authorization: Bearer <token>` y redirige a `/login.html` ante `401`)
  - `AuthClient.requireRole(['ESTUDIANTE', ...])`
  - `AuthClient.logout()`
- `/shared/js/shell.js` — Construye el layout compartido (utility bar, header con usuario actual, rail lateral y drawer de navegación entre los 7 módulos).

### 7.2 Reglas CSS y HTML para cada módulo (`frontend/`)

1. **No** crear `login.html` ni `registro.html` propios en el módulo.
2. Envolver el contenido de cada vista dentro de un contenedor con clase de módulo (ej. `<main class="mod-grupo4">...`), y encapsular **todas** las reglas de `frontend/styles/module.css` bajo ese selector:
   ```css
   .mod-grupo4 .tarjeta-sesion {
     background: var(--surface);
     border: 1px solid var(--border);
     color: var(--ink);
   }
   ```
3. **Prohibido** sobrescribir estilos globales de `html`, `body`, `:root`, `header`, `.utility-bar` o `.glass-drawer`.
4. Usar variables semánticas (`var(--bg)`, `var(--surface)`, `var(--ink)`, `var(--border)`) en lugar de colores fijos para que el **modo oscuro** funcione automáticamente en todo el sistema.
5. Incluir siempre los 3 recursos compartidos en cada vista HTML:
   ```html
   <link rel="stylesheet" href="/shared/css/epn_fis.css" />
   <link rel="stylesheet" href="/modulos/grupo-X/styles/module.css" />
   <script src="/shared/js/auth-client.js"></script>
   <script src="/shared/js/shell.js"></script>
   ```

### 7.3 Manifiesto de navegación `frontend/module.meta.json`

Permite que el Hub registre automáticamente los enlaces de cada grupo en el portal principal y el menú lateral:

```json
{
  "id": "grupo-4",
  "nombre": "Ayudantías de Cátedra y Pares",
  "nombreCorto": "Ayudantías",
  "rutaInicial": "/modulos/grupo-4/views/catalogo.html",
  "enlaces": [
    {
      "label": "Catálogo de Ayudantías",
      "ruta": "/modulos/grupo-4/views/catalogo.html",
      "roles": ["ESTUDIANTE", "DOCENTE", "GESTOR", "ADMIN"]
    },
    {
      "label": "Gestión y Asistencia",
      "ruta": "/modulos/grupo-4/views/gestion-ayudantias.html",
      "roles": ["GESTOR", "ADMIN"]
    }
  ]
}
```

---

## 8. Estándar de Documentación Unificado (Quarto `.qmd` + Normas ISO/IEC/IEEE)

Todos los grupos adoptan **Quarto (`.qmd` → PDF, `documentclass: article`)** como formato único.

### 8.1 Justificación normativa ante la cátedra

| Norma Internacional | Función en el Proyecto | Entregables Asociados |
| :--- | :--- | :--- |
| **ISO/IEC/IEEE 12207:2008** | Marco rector de procesos del ciclo de vida del software (*Procesos de Proyecto*, *Técnicos* y *de Implementación/Soporte*) | Acta de Constitución (Sem. 9), Cronograma WBS y Riesgos (Sem. 11) |
| **ISO/IEC/IEEE 15289:2019** | Define el contenido estándar de los elementos de información/documentos del ciclo de vida | Ficha de control documental obligatoria (código, versión, hito, autores, estado) |
| **ISO/IEC/IEEE 29148:2018** *(evolución de IEEE 830)* | Estructura formal de Ingeniería y Especificación de Requerimientos | SRS (Sem. 12): RF, RNF, actores, reglas de negocio y trazabilidad |
| **ISO/IEC/IEEE 42010:2022** | Descripción formal de arquitectura de software (vistas y decisiones) | Documento de Arquitectura e Integración (Sem. 14) |
| **ISO/IEC/IEEE 29119 (Partes 2–3)** | Procesos y plantillas de documentación de pruebas | Plan e Informe de Pruebas V&V (Sem. 15–16) |

**¿Por qué `.qmd` (Quarto) sobre `.docx`?** Es texto plano auditable en Git (permite revisar cambios por línea en Pull Requests), genera PDFs homogéneos con tipografía académica y se valida automáticamente en GitHub Actions.

### 8.2 Plantilla YAML obligatoria para documentos en `docs/`

```yaml
---
title: "Nombre del Módulo: Título del Entregable"
subtitle: "Hito Semana XX — Ingeniería de Software I (ICCD512 - GR1CC)"
author:
  - "Apellido Nombre (ROL-01: Líder y QA)"
  - "Apellido Nombre (ROL-02: Analista y Docs)"
  - "Apellido Nombre (ROL-03: Backend y BD)"
  - "Apellido Nombre (ROL-04: UI/UX y Frontend)"
institute: "Escuela Politécnica Nacional — Facultad de Ingeniería de Sistemas"
date: "2026-12-28"
lang: es
format:
  pdf:
    documentclass: article
    papersize: a4
    geometry:
      - top=1.5cm
      - bottom=1.5cm
      - left=1.5cm
      - right=1.5cm
    fontsize: 10pt
    linestretch: 1.12
    toc: true
    toc-title: "Contenido"
    number-sections: true
    include-in-header:
      text: |
        \usepackage{enumitem}
        \setlist{nosep, leftmargin=1.5em}
        \usepackage{booktabs}
        \usepackage{longtable}
        \usepackage{graphicx}
---
```

### 8.3 Workflow obligatorio `.github/workflows/docs-check.yml` (copia oficial de Grupo 4)

Cada grupo debe copiar exactamente el siguiente archivo en `.github/workflows/docs-check.yml` dentro de su repositorio independiente:

```yaml
name: Verificación Documental Quarto (ISO 12207)

on:
  pull_request:
    branches: [ develop, main ]
    paths:
      - 'docs/**'
      - '.github/workflows/docs-check.yml'
  workflow_dispatch:

jobs:
  verificar-quarto:
    runs-on: ubuntu-latest
    steps:
      - name: Descargar repositorio
        uses: actions/checkout@v4

      - name: Instalar Quarto CLI y TinyTeX
        uses: quarto-dev/quarto-actions/setup@v2
        with:
          tinytex: true

      - name: Validar renderizado de documentos (.qmd)
        shell: bash
        run: |
          while IFS= read -r -d '' file; do
            echo "Verificando sintaxis de: $file"
            quarto render "$file" --to pdf
          done < <(find docs -name "*.qmd" -print0)
```

### 8.4 Guía rápida de uso y acoplamiento de `docs-check.yml`

1. **Ubicación:** Crear la ruta `.github/workflows/docs-check.yml` en la raíz del repositorio de su grupo y pegar el bloque YAML anterior sin modificar la indentación.
2. **Estructura requerida:** Guardar todos los archivos `.qmd` dentro de la carpeta `docs/` (por ejemplo `docs/semana-12/SRS_GrupoX.qmd`). El workflow detecta recursivamente cualquier `.qmd` bajo `docs/`.
3. **Activación automática:** El check se ejecuta solo cuando un Pull Request hacia `develop` o `main` modifica archivos dentro de `docs/` o el propio workflow.
4. **Ejecución manual:** También puede lanzarse desde la pestaña **Actions → Verificación Documental Quarto (ISO 12207) → Run workflow**.
5. **Revisión de errores frecuentes:**
   - Error de sintaxis YAML en cabecera (`:` sin comillas o espacios incorrectos).
   - Ruta de imagen inexistente en `![...](ruta/relativa.png)` — verificar mayúsculas/minúsculas (Linux es *case-sensitive*).
   - Si el documento usa diagramas `tikz` o paquetes LaTeX extra, agregarlos en `include-in-header` del YAML.
6. **Prueba local opcional antes de hacer push:**
   ```bash
   quarto render docs/semana-12/SRS_GrupoX.qmd --to pdf
   ```

---

## 9. Checklist de Acoplamiento ("Definition of Done" por Grupo)

Antes de solicitar la integración en el Hub, cada líder debe confirmar:

- [ ] El repositorio tiene las carpetas `backend/`, `database/`, `frontend/` y `docs/`.
- [ ] `backend/package.json` declara `"type": "module"` y no exige dependencias incompatibles con `Node.js 24+` / `Express 5`.
- [ ] `backend/src/routes/index.js` exporta `export default function createModuleRouter({ pool, auth })` e incluye `GET /health`.
- [ ] No existen endpoints de login/registro propios ni tablas de credenciales (`password_hash`) duplicadas.
- [ ] `database/01_schema.sql` crea y usa exclusivamente el esquema `grupoX` y referencia `core.usuarios(id)`.
- [ ] Las vistas HTML cargan `/shared/css/epn_fis.css`, `/shared/js/auth-client.js` y `/shared/js/shell.js`.
- [ ] Los estilos propios en `frontend/styles/module.css` están encapsulados bajo `.mod-grupoX` y funcionan en modo claro y oscuro.
- [ ] `frontend/module.meta.json` lista las rutas y roles permitidos del módulo.
- [ ] La documentación en `docs/` está en formato `.qmd` con ficha de control documental ISO/IEC/IEEE 15289.
- [ ] `.github/workflows/docs-check.yml` está activo y en verde en el último PR hacia `main` / `develop`.
- [ ] Si el grupo necesita un permiso/sub-rol adicional en `core.permisos_modulo`, lo notificó a Coordinación.
