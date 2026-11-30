# Diseño académico del Ecosistema Digital Universitario UTP

## Aplicación de los cursos

La selección parte de los temas del ciclo 7 entregados en «Texto pegado.txt». Cada tema participa en una función que se puede demostrar desde la aplicación o inspeccionar en VS Code.

| Tema del ciclo 7 | Decisión de implementación | Cómo comprobarlo |
| --- | --- | --- |
| JavaScript, eventos y formularios | La interfaz recoge el evento de envío, construye un objeto y actualiza la vista con la respuesta. | Enviar una solicitud de tutoría y localizar el controlador en `public/app.js`. |
| Node.js, servicios HTTP, JSON y Fetch API | El navegador consulta la API mediante `fetch`. El servidor comprueba la sesión y el rol antes de consultar MySQL. | En las herramientas del navegador, abrir Red y observar `/api/tutorials` al entrar a Tutorías. |
| Funciones, arreglos y colecciones | La comparación local divide textos en secuencias de cinco palabras y utiliza `Set`, `map` y `filter`. | En Revisión académica, comparar dos párrafos iguales y luego cambiar uno. Revisar `similarity` en `server/review.js`. |
| Programación asíncrona y manejo de errores | Las operaciones de datos usan promesas y `async/await`. Los errores de validación llevan un código HTTP y un mensaje. | Intentar acceder a un PDF de pago antes del desbloqueo y repetir después. |
| Base relacional y normalización | Sedes y carreras son catálogos compartidos. La tabla intermedia `tutorial_enrollments` relaciona estudiantes y tutorías. Su clave compuesta evita inscripciones duplicadas. | Consultar el esquema en Workbench y ejecutar la consulta de tutorías que aparece abajo. |
| Transacciones y reglas de negocio | El desbloqueo registra el acceso y el débito de tokens en una sola transacción. | Abrir dos veces el recurso de 5 tokens y comprobar en Recompensas que existe un solo cargo. |
| Requerimientos, actores y UML | El caso de uso de inscripción se expresa como diagrama de estados y criterios de aceptación. | Con siete inscritos, ingresar como alumna, inscribirse y observar la confirmación. Al retirarse, la sesión vuelve a abierta. |

### Comprobación en MySQL Workbench

```sql
USE ecosistema_utp;
SELECT t.id, t.title, t.status, t.capacity, COUNT(e.student) AS inscritos
FROM tutorials AS t
LEFT JOIN tutorial_enrollments AS e ON e.tutorial = t.id
GROUP BY t.id, t.title, t.status, t.capacity
ORDER BY t.id;

SELECT u.email, l.delta, l.reason, l.ref
FROM ledger AS l
JOIN users AS u ON u.id = l.student
WHERE u.email = 'alumna@demo.utp.test'
ORDER BY l.id;
```

## Actores y permisos

| Actor | Puede realizar |
| --- | --- |
| Estudiante | Solicitar e inscribirse en tutorías, consultar biblioteca, usar tokens, conversar, publicar iniciativas, mantener su portafolio y solicitar acceso deportivo |
| Docente | Programar y cerrar tutorías propias, revisar textos, registrar notas de su sede y carrera, cerrar grupos y aprobar solicitudes deportivas de su sede |
| Estudiante con permiso editorial | Publicar noticias, vincular una iniciativa, consultar métricas y atender postulaciones recibidas en sus publicaciones |
| Comunidad autenticada | Consultar directorio, noticias, portafolios, biblioteca y proyectos, y participar en canales compartidos y conversaciones privadas |

El directorio y las funciones intersedes usan los 15 campus enumerados por la [Dirección de Empleabilidad de la UTP](https://www.utp.edu.pe/empleabilidad/empresas/bolsa-de-trabajo). Hay cuentas de ejemplo en Trujillo y Chiclayo. Las carreras y ciclos del piloto se cargan en la primera ejecución con MySQL.

## Caso de uso de tutoría

```mermaid
stateDiagram-v2
    [*] --> Abierta
    Abierta --> Confirmada: 8 inscritos
    Confirmada --> Abierta: Quedan menos de 8
    Confirmada --> Realizada: Sesión terminada
    Abierta --> Cancelada: Docente organizador
    Confirmada --> Cancelada: Docente organizador
```

La inscripción depende del aforo, el estado y la fecha. El lugar o enlace se muestra al organizador y a los estudiantes inscritos cuando la sesión está confirmada. El importe se calcula en céntimos con la tarifa de S/ 2.50 por estudiante y hora. El docente puede marcar la sesión como realizada una vez terminada, si tuvo al menos ocho inscritos.

## Criterios de aceptación

| Función | Resultado esperado |
| --- | --- |
| Ingreso | El rol se determina en el servidor. Cada panel abre los módulos de su perfil |
| Tutoría | Ocho inscritos en una sesión de una hora confirman el grupo y producen una estimación de S/ 20 |
| Mensajería | Los mensajes privados aparecen únicamente para el emisor y el destinatario |
| Biblioteca | Un PDF de pago permanece protegido hasta el desbloqueo. Repetir la operación conserva el saldo |
| Recompensas | Una nota de 17 queda registrada. Una superior a 17 acredita cinco tokens |
| Tercio | Al cerrar un grupo de sede, carrera, ciclo y periodo, se ponderan las notas finales por créditos. El tercio superior recibe diez tokens. Se incluyen los empates en el límite |
| Noticias | El equipo editorial publica, vincula proyectos y recibe postulaciones. La métrica registra lectores únicos y valoración promedio |
| Gimnasio | El sistema exige acreditación deportiva o aprobación en un taller autorizado de la sede y verifica plazas disponibles |
| Revisión | El docente obtiene coincidencias frente a la fuente ingresada y puede solicitar sugerencias externas con la API configurada |
| Persistencia | Los datos se guardan en MySQL con el motor InnoDB. Las operaciones de saldo y cupos se ejecutan en transacciones |

La regla de tercio en el piloto usa `SUM(nota_final × créditos) / SUM(créditos)`, con una nota final por curso. El cierre requiere al menos tres estudiantes, matrículas válidas y todas las notas finales con sus créditos para cada integrante. Las recompensas se guardan en un historial de movimientos y el saldo se calcula a partir de ese historial.

## Implementación institucional

Para un despliegue institucional, la UTP debe proporcionar las cuentas y matrículas autorizadas, el catálogo de cursos y créditos, la política de cálculo del tercio, las licencias de materiales, los convenios, las reglas de elegibilidad deportiva, las vacantes y un mecanismo de pagos si corresponde. Las cuentas y recursos incluidos sirven para la sustentación del proyecto.
