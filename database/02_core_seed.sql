-- ==========================================================================
-- DATOS SEMILLA DEL ESQUEMA `core` — SISTEMA UNIFICADO FIS-EPN
-- Contrato Técnico de Integración — Sección 5 y Sección 6.1 (Idempotente)
-- Credenciales de prueba local:
--   ADMIN      -> admin@epn.edu.ec      / Admin123*
--   GESTOR     -> gestor@epn.edu.ec     / Gestor123*
--   DOCENTE    -> docente@epn.edu.ec    / Docente123*
--   ESTUDIANTE -> estudiante@epn.edu.ec / Estu123*
-- ==========================================================================

-- 1. Roles globales oficiales (Sección 6.1)
INSERT INTO core.roles (codigo, descripcion) VALUES
  ('ESTUDIANTE', 'Consulta, reserva, solicita o se inscribe en servicios'),
  ('DOCENTE',    'Profesores que emiten avales, solicitan espacios o supervisan'),
  ('GESTOR',     'Personal encargado, ayudantes habilitados o gestores de módulo'),
  ('ADMIN',      'Coordinación y administración global del sistema')
ON CONFLICT (codigo) DO NOTHING;

-- 2. Usuarios institucionales de referencia para pruebas de los 7 grupos
INSERT INTO core.usuarios (correo, nombre_completo, password_hash, activo) VALUES
  ('admin@epn.edu.ec',      'Coordinación General FIS-EPN',   '$2a$10$8z4eElfJJmPeyC2afGcTROwTHZBAWbvbaIrkoQHNP2zI2i6Eg/tG.', TRUE),
  ('gestor@epn.edu.ec',     'Gestor de Servicios FIS-EPN',    '$2a$10$chSlC2MofMAxzkjfyVOw5.XyoFV0BYn4MqqJfJXVifwP2kotzk3rG', TRUE),
  ('docente@epn.edu.ec',    'Dr. Marcos Córdova (Docente)',   '$2a$10$XDgoJeMOvS0dX4ZCxbTXkee9D.x.28VLnuPGLPSb2fNBEu0DdkDg2', TRUE),
  ('estudiante@epn.edu.ec', 'Ana Pérez (Estudiante FIS-EPN)', '$2a$10$ENCtCbfu/eoLH6HJCaVw8.71XS5QWzafdhHkr.nBEqkBq50k8xIgK', TRUE)
ON CONFLICT (correo) DO NOTHING;

-- 3. Asignación de roles globales
INSERT INTO core.usuario_roles (usuario_id, rol_id)
SELECT u.id, r.id
FROM core.usuarios u
JOIN core.roles r ON (
  (u.correo = 'admin@epn.edu.ec'      AND r.codigo = 'ADMIN') OR
  (u.correo = 'gestor@epn.edu.ec'     AND r.codigo = 'GESTOR') OR
  (u.correo = 'docente@epn.edu.ec'    AND r.codigo = 'DOCENTE') OR
  (u.correo = 'estudiante@epn.edu.ec' AND r.codigo = 'ESTUDIANTE')
)
ON CONFLICT (usuario_id, rol_id) DO NOTHING;

-- 4. Permisos específicos por módulo de ejemplo (RBAC híbrido — Sección 6.1)
INSERT INTO core.permisos_modulo (usuario_id, modulo, permiso, activo)
SELECT u.id, p.modulo, p.permiso, TRUE
FROM core.usuarios u
CROSS JOIN (
  VALUES
    ('grupo-2', 'ENCARGADO_LABORATORIO'),
    ('grupo-3', 'OPERADOR_AUDIOVISUAL'),
    ('grupo-4', 'AYUDANTE_CATEDRA'),
    ('grupo-5', 'SECRETARIA'),
    ('grupo-6', 'ENCARGADO_CANCHAS'),
    ('grupo-7', 'PSICOLOGO')
) AS p(modulo, permiso)
WHERE u.correo = 'gestor@epn.edu.ec'
ON CONFLICT (usuario_id, modulo, permiso) DO NOTHING;
