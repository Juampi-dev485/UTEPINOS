# Ecosistema Digital Universitario UTP

Aplicativo académico de demostración para estudiantes y docentes. Reúne tutorías, recursos de investigación, comunicación entre sedes, oportunidades, reconocimientos y preparación deportiva.

## Versión ampliada

Si ya trabajaste con la primera versión MySQL, sigue [Actualizar una instalación existente](docs/ACTIVACION_Y_PRUEBAS.md) antes de iniciar. La misma guía explica cómo demostrar los 14 requisitos y activar los servicios institucionales pendientes.

La cuenta docente de Trujillo también tiene permiso de coordinación en el piloto. **Calificaciones y tercio** reúne catálogo y matrículas. **Postulaciones y seguimiento** permite resolver convocatorias, gestionar talleres, marcas deportivas y convenios y registrar comprobantes externos. Para crear una nueva cuenta verificada desde una terminal administrativa, ejecuta `npm.cmd run cuenta` con el servidor y la base ya configurados.

## Preparación en Windows con Visual Studio Code y MySQL

1. Instala Visual Studio Code, Node.js 24 y MySQL Server 8.4 con MySQL Workbench. Inicia el servicio MySQL de Windows.
2. Extrae el ZIP. En VS Code usa **Archivo → Abrir carpeta** y selecciona **Ecosistema_UTP_MySQL**, la carpeta que contiene `package.json`.
3. Abre una conexión local de administrador en Workbench. Usa **File → Open SQL Script**, selecciona `server/schema.sql` y ejecuta el archivo completo con el botón del rayo. Esto crea la base `ecosistema_utp`, las tablas y sus relaciones.
4. En una pestaña SQL de Workbench crea el usuario de la aplicación. Sustituye la contraseña del ejemplo por una propia.

```sql
CREATE USER 'ecosistema_app'@'localhost' IDENTIFIED BY 'EscribeAquiTuClaveMySQL';
GRANT SELECT, INSERT, UPDATE, DELETE ON ecosistema_utp.* TO 'ecosistema_app'@'localhost';
```

5. Abre **Terminal → Nueva terminal** en VS Code. En PowerShell ejecuta lo siguiente.

```powershell
Copy-Item .env.example .env
npm.cmd ci
```

6. Edita `.env`. Escribe en `DB_PASSWORD` la contraseña del usuario MySQL anterior y ajusta `DB_PORT` si cambiaste el puerto 3306.
7. Pulsa **F5 → Iniciar UTEPINOS** o ejecuta `npm.cmd start`. Abre **http://127.0.0.1:3000**. La primera ejecución carga las cuentas y los ejemplos. Las siguientes reutilizan la información guardada en MySQL.

Si aparece `ECONNREFUSED`, comprueba el servicio y el puerto de MySQL. Ante `ER_ACCESS_DENIED_ERROR`, comprueba el usuario y la contraseña de `.env`. Si falta una tabla, ejecuta el archivo SQL completo del paso 3.

### Cuentas de prueba

Todas usan la contraseña `Campus2026!`. Los tres accesos principales tienen un botón que completa el formulario.

| Perfil | Correo | Qué puedes mostrar |
| --- | --- | --- |
| Estudiante | `alumna@demo.utp.test` | Tutoría a un cupo de confirmarse, 12 tokens, portafolio y acceso al gimnasio |
| Docente | `docente@demo.utp.test` | Tutorías, revisión académica, notas, tercio superior y solicitudes deportivas |
| Estudiante editora | `editor@demo.utp.test` | Canal de noticias, difusión de proyectos, lecturas, valoraciones y postulaciones |
| Otro estudiante | `alumno2@demo.utp.test` | Solicitud de Vóley pendiente y acceso al gimnasio sujeto a aprobación |
| Otra docente | `docente2@demo.utp.test` | Panel docente en Chiclayo y canal reservado para docentes |

### Recorrido de demostración

1. Como estudiante, inscríbete en **JavaScript asíncrono**. Pasa de 7 a 8 inscritos, se confirma y muestra la sala virtual de ejemplo. La sesión de una hora equivale a **S/ 2.50** por estudiante y **S/ 20** para el docente con 8 inscritos.
2. En **Biblioteca digital**, desbloquea **Trabajo de investigación modelo** con 5 tokens. Abre el PDF y consulta el movimiento en el saldo.
3. Como docente, ve a **Revisión académica**. Pega el mismo párrafo en los dos campos de texto y analiza el resultado. En **Calificaciones y tercio**, prueba la consulta de 2026-1, ciclo 6. Al cerrar ese grupo, se reconoce a los estudiantes con los promedios más altos y se habilita su beneficio de tercio.
4. Como estudiante editora de Chiclayo, publica una noticia o abre **Proyectos y emprendimientos** y pulsa **Difundir en noticias**. Desde otra cuenta, léela y valórala. La primera lectura de cada cuenta cuenta para el indicador.
5. Como estudiante, reserva un turno de gimnasio en Trujillo. Para probar un caso con restricción, ingresa como `alumno2@demo.utp.test`. La cuenta docente puede aprobar su solicitud de Vóley y habilitar el acceso.

Las sesiones y turnos de ejemplo se crean con fechas futuras respecto del día en que se genera la base por primera vez.

## Revisión con IA

La comparación local funciona con un texto de referencia que el docente proporciona. Busca coincidencias de cinco palabras consecutivas y muestra el porcentaje de secuencias coincidentes en el texto evaluado. El resultado sirve para revisar posibles coincidencias, citas o paráfrasis. Las referencias disponibles dependen de los textos ingresados.

Para habilitar la asistencia externa:

1. Abre el archivo `.env` que configuraste para MySQL.
2. Completa `OPENAI_API_KEY` y `OPENAI_MODEL` con la clave y el identificador de un modelo compatible disponible para tu cuenta.
3. Reinicia. En **Revisión académica**, el docente puede elegir si envía los textos a la API. La clave se usa en el servidor.

La integración utiliza [OpenAI Responses API](https://platform.openai.com/docs/api-reference/responses/create). Para la demostración usa textos ficticios o autorizados.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `public/` | Interfaz adaptable, vistas y eventos de JavaScript |
| `server/index.js` | Servidor HTTP, sesiones, cookies y enrutamiento |
| `server/modules.js` | Acciones académicas, permisos y reglas por módulo |
| `server/store.js` y `server/schema.sql` | Conexión a MySQL, transacciones InnoDB, tablas relacionales y datos de prueba |
| `server/review.js` | Comparación textual y conexión opcional con IA |
| `resources/` | Cuatro PDF didácticos de la biblioteca |
| `docs/DISENO_ACADEMICO.md` | Relación con los cursos, alcance, reglas y criterios de aceptación |

Las cuentas, notas, convenios, solicitudes, recursos, vacantes, salas y turnos pertenecen a la demostración. Los importes de tutoría se calculan y muestran como estimaciones o montos registrados de prueba. La operación institucional, los cobros, los pagos, los convenios reales y el inicio de sesión con cuentas de la universidad dependen de integraciones autorizadas por la UTP.
