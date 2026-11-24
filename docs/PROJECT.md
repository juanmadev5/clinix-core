# ClinixCore

Sistema de gestión hospitalaria, pensado tanto para médicos independientes como para pequeñas y medianas clínicas.

Cada instalación del sistema sirve a **una sola institución** (un consultorio independiente, una clínica, un hospital). No es multi-tenant: no hay varias instituciones aisladas conviviendo en una misma instalación.

## 1. Modalidades de uso

El sistema debe cubrir dos escenarios de uso con el mismo modelo de roles, pero con flujos distintos:

1. **Médico independiente**: una sola persona atiende a sus propios pacientes, opcionalmente con uno o más ayudantes (`special`). No hay recepción ni selección de médico por especialidad: todo el circuito pasa por el propio médico.
2. **Clínica/hospital pequeño**: hay un `admin` que administra la institución, varios médicos (posiblemente de distintas especialidades), y opcionalmente recepción (`reception`) y pantallas de sala de espera (`display`).

El sistema no obliga a una modalidad u otra: una institución puede empezar sin recepción ni pantallas y sumarlas después, ya que `reception` y `display` son roles opcionales.

## 2. Roles y permisos

- **sys_admin**: rol de más alto nivel. Crea la primera cuenta `admin` de la institución (o, en el caso de un médico independiente, la primera cuenta `medic`). Tiene acceso a un panel dedicado de observabilidad/logs del sistema. **No accede a datos clínicos de pacientes.**

- **admin**: administra la institución. Puede:
  - Crear cuentas de médicos (`medic`), y también otras cuentas `admin` — una institución real puede necesitar más de un `admin`, no solo el único `admin` (o `medic`) que `sys_admin` crea una vez al arrancar.
  - Configurar el horario de atención de cada médico (días, horas, duración de consulta por especialidad) — ver sección 4.
  - Definir las especialidades médicas propias de la institución (no hay un catálogo fijo global; cada institución define las suyas).
  - Asignar, de forma opcional, un número de consultorio a cada médico.
  - Decidir, caso por caso, qué acceso a los datos de pacientes tiene cada médico o colaborador dentro de la institución.
  - **No accede a los datos clínicos de los pacientes.**

- **medic**: accede a los datos clínicos de los pacientes que atiende (ver sección 3). Puede tener habilitada más de una especialidad.
  - **Caso médico independiente**: no existe una cuenta `admin` separada; el propio médico cumple ese rol sobre su propio consultorio (configura su horario, crea su `special`, etc.).
  - **Caso clínica**: el acceso de cada médico a los pacientes no es automático; lo determina el `admin` de la institución.

- **special**: ayudante de un médico independiente (puede ser, a su vez, otro médico). Tiene acceso automático e inmediato a todos los pacientes del médico que lo creó, sin necesidad de autorización adicional. Este acceso automático es una particularidad del contexto de médico independiente: en una clínica con `admin`, el acceso de cualquier colaborador a los pacientes lo define el `admin` caso por caso, no es automático.

- **reception**: registra los turnos de los pacientes con los médicos de la institución. Puede:
  - Dar de alta la ficha de un paciente nuevo.
  - Agendar un turno: el paciente indica la especialidad que necesita, recepción ve la lista de médicos de esa especialidad y elige a cuál asignarlo, respetando las franjas horarias disponibles de cada médico (ver sección 4).
  - Cancelar o reprogramar turnos ya agendados. **Es el único rol habilitado para cancelar/reprogramar turnos** — o el propio médico/special en el caso de médico independiente, ya que allí no existe una cuenta `reception` que pueda hacerlo.

- **display**: rol dedicado a configurar la señalización de sala de espera de la institución. Puede:
  - Registrar pasillos y los consultorios que pertenecen a cada pasillo.
  - Asignar un médico a un pasillo — solo puede asignarse un médico que ya tenga un número de consultorio asignado por el `admin`; si un médico no tiene consultorio asignado, no es elegible para esta asignación.
  - Es el único rol que puede realizar esta asignación médico↔pasillo.

## 3. Historia clínica del paciente

La ficha de un paciente debe permitir registrar, a lo largo del tiempo y a través de distintas consultas:

- Diagnósticos y notas de consulta (texto libre por consulta).
- Recetas/prescripciones médicas (medicamento, dosis, duración).
- Alergias y antecedentes relevantes, como datos persistentes del paciente (no atados a una consulta puntual).
- Adjuntos de estudios médicos (análisis de laboratorio, imágenes, etc.).

El acceso a toda esta información está restringido a quienes tienen acceso a datos de pacientes (`medic`, `special`, y colaboradores que el `admin` autorice explícitamente en el caso de clínica). `sys_admin` y `admin` nunca acceden a esta información.

## 4. Turnos y agenda

- Los turnos **no son autogestionados por el paciente**: siempre los crea personal de la institución (recepción, o el propio médico/special en el caso independiente). No hay, por ahora, una cuenta de "paciente" que inicie sesión en el sistema.
- Cada médico tiene configurado, por el `admin` de la institución (o por sí mismo en el caso independiente):
  - Días y horario de atención.
  - Duración promedio de consulta por cada especialidad que tiene habilitada.
- A partir de esos datos, el sistema calcula automáticamente las franjas de turnos disponibles de cada médico (horario de atención ÷ duración de consulta de la especialidad correspondiente), y estas franjas son las que recepción utiliza para agendar turnos.
- En el caso de clínica, el flujo de agendamiento es: el paciente indica la especialidad requerida → recepción ve la lista de médicos de esa especialidad con sus franjas disponibles → recepción asigna al paciente a un médico y una franja concreta.
- Solo `reception` puede cancelar o reprogramar un turno ya creado — o el propio médico/special en el caso independiente, siguiendo la misma derivación de modalidad que su creación (nadie más podría cancelar/reprogramar un turno en ese caso, al no existir `reception`).

## 5. Sala de espera y pantallas (`display`)

Pensado especialmente para clínicas (pero de uso opcional en cualquier institución, incluido el médico independiente):

- El rol `display` registra los pasillos de la institución y los consultorios que hay en cada pasillo.
- El `admin` puede asignar, de forma opcional, un número de consultorio a cada médico.
- El rol `display` asigna médicos (que ya tengan consultorio asignado) a un pasillo concreto.
- Cada pasillo tiene una sección dedicada en el sistema que muestra, en tiempo real:
  - Los pacientes en cola para ese pasillo.
  - Qué médico está atendiendo en cada consultorio del pasillo.
  - Qué paciente está siendo atendido actualmente por cada médico.
- El médico marca en el sistema cuando finaliza la atención de un paciente, y decide cuándo llamar al siguiente.
- El orden de atención dentro de la cola respeta el orden del turno asignado (no el orden de llegada física, ni una elección manual del médico).
- Al llamar al siguiente paciente, la pantalla del pasillo correspondiente debe anunciar por voz (texto a voz) el nombre del paciente, el consultorio y el médico al que debe dirigirse.

## 6. Observabilidad y logs (`sys_admin`)

El panel dedicado de `sys_admin` debe centralizar:

- Eventos de seguridad y acceso: inicios de sesión, intentos fallidos, cambios de permisos, creación de cuentas `admin`/`medic`.
- Errores técnicos del sistema: excepciones, fallos de servicios, problemas de rendimiento.
- Trazabilidad de acciones de negocio: quién creó, editó o eliminó qué (pacientes, turnos, consultas), con fines de auditoría.

Este panel no da acceso a datos clínicos de pacientes; es información operativa del sistema, no del contenido médico.

## 7. Fuera de alcance (por ahora)

- Autogestión de turnos por parte del paciente (cuenta de paciente con login propio).
- Notificaciones externas al paciente (recordatorios por email/SMS).
- Facturación o cobro de consultas.
- Multi-tenancy (varias instituciones aisladas en una misma instalación).
- Catálogo global/fijo de especialidades médicas (cada institución define las propias).

## 8. Puntos a definir más adelante

- Alcance exacto de lo que `reception` puede ver de la historia clínica de un paciente al momento de agendar (solo datos de contacto/identificación vs. algo más).
- Política ante consultas de urgencia que no entran en las franjas calculadas automáticamente (¿se permite "forzar" un turno fuera de franja?).
- Reportes/estadísticas para `admin` (ej. pacientes atendidos por día, por médico).
