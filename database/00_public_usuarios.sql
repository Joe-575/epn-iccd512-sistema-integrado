-- ==========================================================================
-- ESQUEMA CENTRAL DE AUTENTICACIÓN — REPOSITORIO PADRE EPN (ICCD512 - GR1CC)
-- Tabla compartida por los 7 grupos: public.usuarios
-- Alineada con RF-01..RF-04, RN-10 y RNF-06
-- ==========================================================================

CREATE TABLE IF NOT EXISTS public.usuarios (
    id                SERIAL PRIMARY KEY,
    nombre_completo   VARCHAR(120) NOT NULL,
    correo            VARCHAR(120) NOT NULL UNIQUE,
    password_hash     VARCHAR(255) NOT NULL,
    rol               VARCHAR(20)  NOT NULL DEFAULT 'ESTUDIANTE'
                      CHECK (rol IN ('ADMINISTRADOR', 'ESTUDIANTE')),
    activo            BOOLEAN      NOT NULL DEFAULT TRUE,
    fecha_creacion    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
