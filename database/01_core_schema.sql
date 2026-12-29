-- ==========================================================================
-- ESQUEMA CENTRAL `core` — SISTEMA UNIFICADO FIS-EPN (SGA-FIS-Integracion)
-- Base de datos institucional: sga_fis_epn (PostgreSQL 18 Multi-Esquema)
-- Contrato Técnico de Integración — Sección 5.1 (Idempotente)
-- ==========================================================================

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
  modulo      VARCHAR(20) NOT NULL,   -- ej: 'grupo-1' .. 'grupo-7'
  permiso     VARCHAR(50) NOT NULL,   -- ej: 'AYUDANTE_CATEDRA', 'SECRETARIA', 'PSICOLOGO'
  activo      BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (usuario_id, modulo, permiso)
);

CREATE INDEX IF NOT EXISTS idx_core_usuarios_correo ON core.usuarios (correo);
CREATE INDEX IF NOT EXISTS idx_core_permisos_usuario_modulo ON core.permisos_modulo (usuario_id, modulo) WHERE activo = TRUE;
