-- Datos de prueba para desarrollo local. NO cargar en producción.
-- Uso: psql "$DATABASE_URL" -f supabase/seed.sql   (o `supabase db reset`, que lo carga solo)
-- Todo es ficticio; los correos son @ejemplo.org.

begin;

-- Usuarios del panel (uno por rol, para probar permisos)
insert into usuarios (id, email, nombre, roles) values
  ('00000000-0000-4000-8000-000000000001', 'admin@ejemplo.org', 'Andrea Admin', '{admin}'),
  ('00000000-0000-4000-8000-000000000002', 'coordinacion@ejemplo.org', 'Carla Coordinación', '{coordinacion}'),
  ('00000000-0000-4000-8000-000000000003', 'finanzas@ejemplo.org', 'Fernando Finanzas', '{finanzas}'),
  ('00000000-0000-4000-8000-000000000004', 'voluntariado@ejemplo.org', 'Valeria Voluntaria', '{voluntariado}'),
  ('00000000-0000-4000-8000-000000000005', 'contenido@ejemplo.org', 'Paula Contenido', '{contenido}')
on conflict (email) do nothing;

-- Personas
insert into personas (id, nombre, whatsapp, email, sector, consentimiento_whatsapp, consentimiento_at, origen) values
  ('10000000-0000-4000-8000-000000000001', 'María Hogar', '+593991110001', 'maria@ejemplo.org', 'Cumbayá', true, now(), 'instagram'),
  ('10000000-0000-4000-8000-000000000002', 'Jorge Hogar', '+593991110002', null, 'La Carolina', true, now(), 'referido'),
  ('10000000-0000-4000-8000-000000000003', 'Lucía Donante', '+593991110003', 'lucia@ejemplo.org', 'Tumbaco', true, now(), 'web'),
  ('10000000-0000-4000-8000-000000000004', 'Pedro Adoptante', '+593991110004', 'pedro@ejemplo.org', 'El Batán', true, now(), 'web'),
  ('10000000-0000-4000-8000-000000000005', 'Clínica Veterinaria Norte', '+593991110005', null, 'Quito Norte', false, null, 'proveedor')
on conflict do nothing;

update personas set tipo = 'organizacion' where id = '10000000-0000-4000-8000-000000000005';

insert into persona_roles (persona_id, rol) values
  ('10000000-0000-4000-8000-000000000001', 'hogar_temporal'),
  ('10000000-0000-4000-8000-000000000001', 'donante'),
  ('10000000-0000-4000-8000-000000000002', 'hogar_temporal'),
  ('10000000-0000-4000-8000-000000000002', 'transportista'),
  ('10000000-0000-4000-8000-000000000003', 'donante'),
  ('10000000-0000-4000-8000-000000000004', 'adoptante'),
  ('10000000-0000-4000-8000-000000000005', 'veterinario')
on conflict do nothing;

insert into hogares_temporales (persona_id, acepta_especies, acepta_tamanos, capacidad, puede_transportar, tipo_vivienda) values
  ('10000000-0000-4000-8000-000000000001', '{perro,gato}', '{pequeno,mediano}', 2, false, 'Casa con patio'),
  ('10000000-0000-4000-8000-000000000002', '{perro}', '{pequeno,mediano,grande}', 1, true, 'Departamento')
on conflict do nothing;

-- Animales
insert into animales (id, slug, nombre, especie, sexo, tamano, fecha_nacimiento_estimada, estado, fecha_rescate, sector_rescate, esterilizado, historia, personalidad, hogar_actual_id, publicado) values
  ('20000000-0000-4000-8000-000000000001', 'luna', 'Luna', 'perro', 'hembra', 'mediano', '2024-03-01', 'en_adopcion', '2026-09-10', 'Conocoto', true,
   'La encontraron en una quebrada con una pata lastimada. Se recuperó en hogar temporal.', 'Tranquila y cariñosa; se lleva bien con otros perros.', '10000000-0000-4000-8000-000000000001', true),
  ('20000000-0000-4000-8000-000000000002', 'mishi', 'Mishi', 'gato', 'macho', 'pequeno', '2025-06-01', 'en_hogar_temporal', '2026-11-02', 'La Mariscal', false,
   'Rescatado de un techo durante una lluvia.', 'Juguetón y curioso.', '10000000-0000-4000-8000-000000000001', false),
  ('20000000-0000-4000-8000-000000000003', 'rocky', 'Rocky', 'perro', 'macho', 'grande', '2022-01-01', 'en_tratamiento', '2026-12-05', 'Calderón', false,
   'Atropellado; en recuperación de una fractura.', null, null, false)
on conflict do nothing;

insert into estancias (animal_id, hogar_id, lugar, desde, hasta) values
  ('20000000-0000-4000-8000-000000000001', null, 'Clínica Veterinaria Norte', '2026-09-10', '2026-09-20'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', null, '2026-09-20', null),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', null, '2026-11-02', null),
  ('20000000-0000-4000-8000-000000000003', null, 'Clínica Veterinaria Norte', '2026-12-05', null);

insert into animal_eventos (animal_id, tipo, fecha, descripcion, publico, registrado_por) values
  ('20000000-0000-4000-8000-000000000001', 'rescate', '2026-09-10 12:00-05', 'Rescatada en Conocoto', true, '00000000-0000-4000-8000-000000000002'),
  ('20000000-0000-4000-8000-000000000001', 'esterilizacion', '2026-10-01 12:00-05', 'Esterilización sin complicaciones', true, '00000000-0000-4000-8000-000000000002'),
  ('20000000-0000-4000-8000-000000000001', 'cambio_estado', '2026-10-15 12:00-05', 'Lista para adopción', true, '00000000-0000-4000-8000-000000000002'),
  ('20000000-0000-4000-8000-000000000002', 'rescate', '2026-11-02 12:00-05', 'Rescatado en La Mariscal', true, '00000000-0000-4000-8000-000000000002'),
  ('20000000-0000-4000-8000-000000000003', 'rescate', '2026-12-05 12:00-05', 'Rescatado en Calderón', true, '00000000-0000-4000-8000-000000000002'),
  ('20000000-0000-4000-8000-000000000003', 'atencion_veterinaria', '2026-12-06 12:00-05', 'Radiografía: fractura de fémur. Cirugía programada.', false, '00000000-0000-4000-8000-000000000002');

insert into solicitudes_adopcion (animal_id, persona_id, estado) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000004', 'recibida');

-- Adopción concretada hace 20 días, con el seguimiento de los 3 días hecho y el de los 15 vencido
insert into animales (id, slug, nombre, especie, sexo, tamano, estado, esterilizado, fecha_rescate) values
  ('20000000-0000-4000-8000-000000000004', 'canela', 'Canela', 'perro', 'hembra', 'pequeno', 'adoptado', true, '2026-08-01')
on conflict do nothing;

insert into solicitudes_adopcion (id, animal_id, persona_id, estado, asignada_a, concretada_at, respuestas) values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004',
   'concretada', '00000000-0000-4000-8000-000000000002', now() - interval '20 days',
   '{"vivienda": "Casa con patio", "porQue": "Queremos una compañera para nuestro otro perro.", "otrosEnCasa": "Pareja y un perro adulto"}')
on conflict do nothing;

insert into animal_eventos (animal_id, tipo, fecha, descripcion, publico, registrado_por) values
  ('20000000-0000-4000-8000-000000000004', 'adopcion', now() - interval '20 days', '¡Encontró familia!', true, '00000000-0000-4000-8000-000000000002'),
  ('20000000-0000-4000-8000-000000000004', 'seguimiento_adopcion', now() - interval '17 days', 'Se adaptó bien; ya juega con el otro perro.', false, '00000000-0000-4000-8000-000000000002');

insert into traslados (animal_id, origen, destino, fecha_hora, conductor_id, estado) values
  ('20000000-0000-4000-8000-000000000003', 'Clínica Veterinaria Norte', 'Hogar de Jorge', now() + interval '3 days', '10000000-0000-4000-8000-000000000002', 'pendiente');

insert into pedidos_hogar (animal_id, desde, requisitos) values
  ('20000000-0000-4000-8000-000000000003', current_date + 3, 'Perro grande en recuperación: planta baja, sin escaleras.');

-- Dinero
insert into pagos (persona_id, animal_id, monto_centavos, metodo, estado, aprobado_at) values
  ('10000000-0000-4000-8000-000000000003', null, 2500, 'transferencia', 'aprobado', now() - interval '10 days'),
  ('10000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', 5000, 'transferencia', 'pendiente', null);

insert into suscripciones (persona_id, animal_id, monto_centavos, metodo, dia_cobro, estado, proximo_cobro) values
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 1000, 'transferencia', 5, 'activa', '2027-01-05');

insert into gastos (categoria, descripcion, monto_centavos, fecha, animal_id, proveedor_id, pagado_por, estado_reembolso, registrado_por) values
  ('veterinaria', 'Radiografía Rocky', 4500, '2026-12-06', '20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000005', null, 'no_aplica', '00000000-0000-4000-8000-000000000003'),
  ('alimento', 'Saco de croquetas', 3200, '2026-12-08', '20000000-0000-4000-8000-000000000001', null, '10000000-0000-4000-8000-000000000001', 'pendiente', '00000000-0000-4000-8000-000000000003');

commit;

-- Costos previstos: lo que ya se sabe que va a costar (base del equilibrio y las prioridades)
insert into costos_previstos (id, animal_id, categoria, descripcion, monto_centavos, recurrencia, prioridad, fecha, registrado_por) values
  ('40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'alimento', 'Alimento para perro grande', 3000, 'mensual', 'normal', '2026-11-01', '00000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000003', 'veterinaria', 'Cirugía de rodilla', 25000, 'unica', 'urgente', '2027-01-15', '00000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000002', 'arena_e_higiene', 'Arena y comida de gato', 1800, 'mensual', 'normal', '2026-11-01', '00000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000002', 'esterilizacion', 'Esterilización', 4000, 'unica', 'alta', '2027-01-31', '00000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000005', null, 'operacion', 'Hosting, dominio y WhatsApp Business', 1500, 'mensual', 'normal', '2026-12-01', '00000000-0000-4000-8000-000000000003')
on conflict do nothing;

-- Metas de la fundación
insert into metas (id, titulo, metrica, objetivo, desde, hasta, registrado_por) values
  ('50000000-0000-4000-8000-000000000001', 'Padrinazgos cubren el 80 % del costo mensual', 'cobertura_mensual', 80, '2026-12-01', '2027-06-30', '00000000-0000-4000-8000-000000000001'),
  ('50000000-0000-4000-8000-000000000002', '3 meses de reserva', 'reserva_meses', 3, '2026-12-01', '2027-12-31', '00000000-0000-4000-8000-000000000001'),
  ('50000000-0000-4000-8000-000000000003', '12 adopciones en el año', 'adopciones', 12, '2026-12-01', '2027-11-30', '00000000-0000-4000-8000-000000000001')
on conflict do nothing;
