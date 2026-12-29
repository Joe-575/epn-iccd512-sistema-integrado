# SGA-FIS-Integracion — Hub/Shell del Sistema Unificado FIS-EPN

> **Asignatura:** Ingeniería de Software I (`ICCD512 - GR1CC`, Periodo `2026-B`)  
> **Institución:** Escuela Politécnica Nacional (EPN) — Facultad de Ingeniería de Sistemas (FIS)  
> **Contrato Rector:** [CONTRATO_INTEGRACION_CURSO.md](./CONTRATO_INTEGRACION_CURSO.md) (`v1.0.0`)

Repositorio **Hub/Shell** encargado de unificar los **7 módulos independientes** del curso mediante **Git Submodules**, un solo servidor **Node.js 24+ / Express 5 (ES Modules)**, una base de datos **PostgreSQL 18 multi-esquema** (`sga_fis_epn`), autenticación centralizada **JWT + RBAC híbrido** (`core.*`) y el **Shell visual compartido** (`/shared/css/epn_fis.css`, `/shared/js/auth-client.js`, `/shared/js/shell.js`).

---

## 1. Módulos Oficiales Registrados en el Hub

| Grupo | Módulo / Dominio | Esquema BD | Prefijo API | Ruta Frontend | Carpeta Submódulo | Repositorio Oficial |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **G1** | Tutorías Académicas EPN | `grupo1` | `/api/v1/grupo-1` | `/modulos/grupo-1/` | `submodulos/grupo-1` | [Carolay28/tutorias-academicas-epn](https://github.com/Carolay28/tutorias-academicas-epn.git) |
| **G2** | Reservas de Laboratorios y Salas de Estudio | `grupo2` | `/api/v1/grupo-2` | `/modulos/grupo-2/` | `submodulos/grupo-2` | [ricardeinzz/Grupo2-Laboratorios-Salas](https://github.com/ricardeinzz/Grupo2-Laboratorios-Salas) |
| **G3** | Préstamo de Equipos Audiovisuales | `grupo3` | `/api/v1/grupo-3` | `/modulos/grupo-3/` | `submodulos/grupo-3` | [DAM12CODS/Prestamo-de-Equipos-Audiovisuales](https://github.com/DAM12CODS/Prestamo-de-Equipos-Audiovisuales) |
| **G4** | SGA-EPN (Ayudantías de Cátedra y Pares) | `grupo4` | `/api/v1/grupo-4` | `/modulos/grupo-4/` | `submodulos/grupo-4` | [jairdavid06/SGA-EPN-Grupo4](https://github.com/jairdavid06/SGA-EPN-Grupo4) |
| **G5** | Sistema de Turnos de Secretaría | `grupo5` | `/api/v1/grupo-5` | `/modulos/grupo-5/` | `submodulos/grupo-5` | [venuzBG/sistema_turnos_secretaria](https://github.com/venuzBG/sistema_turnos_secretaria) |
| **G6** | Reservas de Canchas | `grupo6` | `/api/v1/grupo-6` | `/modulos/grupo-6/` | `submodulos/grupo-6` | [Joe-575/epn-iccd512-grupo6-canchas](https://github.com/Joe-575/epn-iccd512-grupo6-canchas) |
| **G7** | Citas de Bienestar Estudiantil | `grupo7` | `/api/v1/grupo-7` | `/modulos/grupo-7/` | `submodulos/grupo-7` | [KineticBlaze23/citas_bienestar_estudiantil_G7](https://github.com/KineticBlaze23/citas_bienestar_estudiantil_G7) |

---

## 2. Arquitectura del Hub

```text
epn-iccd512-sistema-integrado/
├── backend/
│   └── src/
│       ├── config/
│       │   ├── db.js                 # Pool PostgreSQL 18 compartido (sga_fis_epn)
│       │   ├── env.js                # Variables de entorno (JWT exp: 2h)
│       │   └── modulos.json          # Registro oficial de los 7 grupos
│       ├── loader/
│       │   └── submodulos.loader.js  # Fusible ESM: monta routes/index.js + module.meta.json
│       ├── middlewares/
│       │   ├── auth.middleware.js    # ctx.auth: requireAuth, requireRole, requireModulePermission
│       │   └── error.middleware.js   # Convención JSON de errores HTTP (400..500)
│       ├── routes/
│       │   └── auth.routes.js        # /api/v1/auth/{register,login,me,logout}
│       ├── services/
│       │   └── auth.store.js         # Persistencia en core.* (PostgreSQL) con espejo local automático
│       ├── app.js
│       └── server.js
├── database/
│   ├── 01_core_schema.sql            # Esquema central core (usuarios, roles, usuario_roles, permisos_modulo)
│   └── 02_core_seed.sql              # Semillas idempotentes para los 4 roles globales y sub-roles
├── frontend/
│   ├── shared/
│   │   ├── css/epn_fis.css           # Tokens institucionales, modo claro/oscuro y componentes
│   │   └── js/
│   │       ├── auth-client.js        # window.AuthClient (apiFetch, requireRole, logout)
│   │       └── shell.js              # Utility bar (A-/A+), header, rail colapsable y glass drawer
│   ├── js/
│   │   ├── login.js
│   │   └── portal.js
│   ├── index.html                    # Portal Principal de los 7 módulos
│   └── login.html                    # Acceso único SSO
├── scripts/
│   ├── vincular-submodulos.ps1       # Vincula los 7 repositorios como git submodules (Windows)
│   └── vincular-submodulos.sh        # Vincula los 7 repositorios como git submodules (Linux/macOS)
├── submodulos/                       # Punto de montaje de submodulos/grupo-1 .. grupo-7
├── .env.example
├── CONTRATO_INTEGRACION_CURSO.md
└── package.json
```

---

## 3. Ejecución Rápida Local

1. **Instalar dependencias** (`Node.js 24 LTS` o superior):
   ```bash
   npm install
   ```
2. **(Opcional) Configurar PostgreSQL 18 (`sga_fis_epn`):**
   - Copiar `.env.example` a `.env` y definir `DATABASE_URL`.
   - Ejecutar `database/01_core_schema.sql` y `database/02_core_seed.sql`.
   - *Nota:* Si aún no configuras `DATABASE_URL`, el Hub levanta automáticamente un almacén en memoria espejo de `core.*` para probar el login, RBAC y vistas de inmediato.
3. **Iniciar el servidor Hub:**
   ```bash
   npm run dev
   ```
4. Abrir `http://localhost:3000`.

### Credenciales semilla para pruebas RBAC

| Rol Global | Correo | Contraseña | Permisos de módulo incluidos (`core.permisos_modulo`) |
| :--- | :--- | :--- | :--- |
| `ESTUDIANTE` | `estudiante@epn.edu.ec` | `Estu123*` | — |
| `DOCENTE` | `docente@epn.edu.ec` | `Docente123*` | — |
| `GESTOR` | `gestor@epn.edu.ec` | `Gestor123*` | `grupo-2`: `ENCARGADO_LABORATORIO`, `grupo-3`: `OPERADOR_AUDIOVISUAL`, `grupo-4`: `AYUDANTE_CATEDRA`, `grupo-5`: `SECRETARIA`, `grupo-6`: `ENCARGADO_CANCHAS`, `grupo-7`: `PSICOLOGO` |
| `ADMIN` | `admin@epn.edu.ec` | `Admin123*` | Acceso total global y a permisos de módulo |

---

## 4. Cómo Vincular los Submódulos de los Grupos

Para conectar uno solo (por ejemplo, **Grupo 6**):
```bash
git submodule add https://github.com/Joe-575/epn-iccd512-grupo6-canchas.git submodulos/grupo-6
```

Para vincular automáticamente los **7 repositorios oficiales**:
- En **Windows (PowerShell)**:
  ```powershell
  .\scripts\vincular-submodulos.ps1
  ```
- En **Linux / macOS (Bash)**:
  ```bash
  bash ./scripts/vincular-submodulos.sh
  ```

> Gracias al **Fusible Anti-Caídas** en `backend/src/loader/submodulos.loader.js`, si un grupo aún no ha sido clonado o aún no cumple la firma `export default function createModuleRouter({ pool, auth })` en `backend/src/routes/index.js`, el Hub aísla únicamente a ese grupo y mantiene operativos a todos los demás.
