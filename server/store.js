import mysql from 'mysql2/promise'
import { AsyncLocalStorage } from 'node:async_hooks'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'ecosistema_app',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ecosistema_utp',
  charset: 'utf8mb4',
  connectionLimit: 8,
  dateStrings: true,
  decimalNumbers: true,
  namedPlaceholders: true
})
export const closeStore = () => pool.end()
const connections = new AsyncLocalStorage()

async function execute(sql, params) {
  const connection = connections.getStore() || pool
  const values = params.length === 1 && params[0]?.constructor === Object ? params[0] : params
  const [result] = await connection.execute(sql, values)
  return result
}
export const all = (sql, ...params) => execute(sql, params)
export const run = (sql, ...params) => execute(sql, params)
export async function one(sql, ...params) {
  const rows = await execute(sql, params)
  return rows[0]
}

export async function transaction(action) {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    // Serializa operaciones compuestas del piloto, incluso entre dos instancias del servidor.
    await connection.query('SELECT id FROM transaction_guard WHERE id=1 FOR UPDATE')
    const result = await connections.run(connection, action)
    await connection.commit()
    return result
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  return salt + ':' + scryptSync(password, salt, 64).toString('hex')
}

export function verifyPassword(password, hash) {
  const [salt, expected] = hash.split(':')
  return timingSafeEqual(Buffer.from(expected, 'hex'), scryptSync(password, salt, 64))
}

export function peruTime(days, hour = 17) {
  const now = new Date(Date.now() + (days * 24 - 5) * 3600000)
  return now.toISOString().slice(0, 10) + 'T' + String(hour).padStart(2,'0') + ':00:00-05:00'
}

export async function seed() {
  await transaction(async () => {
    if (await one('SELECT id FROM users LIMIT 1')) return
    const campuses = [['TRU','Trujillo'],['CHC','Chiclayo'],['PIU','Piura'],['LIM','Lima Centro'],['LNO','Lima Norte'],['LSU','Lima Sur'],['ATE','Ate'],['SJL','San Juan de Lurigancho'],['AQP','Arequipa'],['ICA','Ica'],['HUA','Huancayo'],['CHI','Chimbote'],['PUC','Pucallpa'],['IQT','Iquitos'],['TAC','Tacna']]
    const careers = [['SIS','Ingeniería de Sistemas y Software'],['COM','Ciencias de la Comunicación'],['MAR','Administración y Marketing'],['DEP','Ciencias del Deporte (propuesta)'],['IND','Ingeniería Industrial'],['DER','Derecho'],['PSI','Psicología']]
    for (const row of campuses) await run('INSERT INTO campuses VALUES (?,?)', ...row)
    for (const row of careers) await run('INSERT INTO careers VALUES (?,?)', ...row)
    const password = hashPassword('Campus2026!')
    const accounts = [
      [1,'alumna','Valeria Torres','student','TRU','SIS',6,0],
      [2,'docente','Miguel Salazar','teacher','TRU','SIS',null,0],
      [3,'editor','Lucía Ramos','student','CHC','COM',6,1],
      [4,'alumno2','Diego Vega','student','TRU','SIS',6,0],
      [5,'alumna3','Camila Rojas','student','TRU','SIS',6,0],
      [6,'alumno4','Javier Ruiz','student','TRU','SIS',6,0],
      [7,'alumna5','Andrea Díaz','student','TRU','SIS',6,0],
      [8,'alumno6','Mateo León','student','TRU','SIS',6,0],
      [9,'alumna7','Sofía Paz','student','TRU','SIS',6,0],
      [10,'alumno8','Gabriel Soto','student','TRU','SIS',6,0],
      [11,'alumna9','Daniela Ríos','student','TRU','SIS',6,0],
      [12,'docente2','María Pérez','teacher','CHC','COM',null,0]
    ]
    for (const [id,alias,name,role,campus,career,cycle,editor] of accounts) {
      await run('INSERT INTO users(id,email,name,password,role,campus,career,cycle,editor) VALUES(?,?,?,?,?,?,?,?,?)',
        id, alias + '@demo.utp.test', name, password, role, campus, career, cycle, editor)
    }
    await run('INSERT INTO ledger(student,delta,reason,ref) VALUES (1,2,?,?)','Saldo de demostración','seed')
    for (const [index, student] of [1,4,5,6,7,8,9,10,11].entries()) {
      for (const [course, score, credits] of [['Teoría de sistemas',19-index,4],['Javascript avanzado',20-index,3]]) {
        const grade = await run('INSERT INTO grades(student,teacher,term,course,kind,score,credits) VALUES (?,2,?,?,?,?,?)',
          student,'2026-1',course,'Final',score,credits)
        if (score>17) await run('INSERT INTO ledger(student,delta,reason,ref) VALUES (?,?,?,?)',
          student,5,'Final · '+course,'grade:'+grade.insertId)
      }
    }
    await run("INSERT INTO requests(student,topic,mode,details) VALUES (1,'Promesas y async/await','Virtual','Quisiera practicar errores de red y uso de Promise.all.')")
    await run("INSERT INTO tutorials(id,teacher,title,campus,career,cycle,mode,starts,minutes,capacity,place) VALUES (1,2,?,'TRU','SIS',6,'Virtual',?,60,12,?)",'JavaScript asíncrono',peruTime(2),'https://meet.jit.si/utp-ecosistema-demo-js')
    await run("INSERT INTO tutorials(id,teacher,title,campus,career,cycle,mode,starts,minutes,capacity,place) VALUES (2,2,?,'TRU','SIS',6,'Presencial',?,120,16,?)",'Modelado UML y casos de uso',peruTime(4,16),'Laboratorio A-203 · Trujillo (referencial)')
    for (const student of [4,5,6,7,8,9,10]) await run('INSERT INTO tutorial_enrollments VALUES (1,?)',student)
    for (const row of [
      ['students','Vida estudiantil','student','Organización, estudio y coordinación entre alumnos.'],
      ['teachers','Sala docente','teacher','Intercambio de materiales y prácticas de evaluación.'],
      ['general','Comunidad intersedes','all','Conversa con otras carreras y campus.'],
      ['orientation','Orientación académica','all','Solicita ayuda extracurricular y comparte recursos.']
    ]) await run('INSERT INTO channels VALUES (?,?,?,?)',...row)
    await run("INSERT INTO messages(author,channel,body) VALUES (2,'orientation',?)",'¿Tienes dudas sobre tu proyecto de software? Comparte aquí el tema y el ciclo.')
    await run("INSERT INTO messages(author,channel,body) VALUES (3,'general',?)",'Desde Chiclayo buscamos proyectos estudiantiles para entrevistar en el canal.')
    await run("INSERT INTO messages(author,recipient,body) VALUES (2,1,?)",'Hola, Valeria. Puedes solicitar una tutoría desde el panel si necesitas revisar async/await.')
    for (const row of [
      [1,'Guía de un sistema universitario','Ejemplo de alcance, actores y requisitos de un sistema de tutorías.','Proyecto guía','SIS',0,'guia-sistema.pdf'],
      [2,'Trabajo de investigación modelo','Planteamiento, preguntas y estructura de un informe de investigación aplicado a la educación.','Tesis modelo','SIS',5,'tesis-modelo.pdf'],
      [3,'Producción de un canal universitario','Guía para planear entrevistas, escaletas y métricas de audiencia.','Guía','COM',0,'canal-universitario.pdf'],
      [4,'Validación de un emprendimiento','Ejercicio para explorar un segmento de clientes y probar una propuesta de valor.','Proyecto guía','MAR',3,'validacion-emprendimiento.pdf']
    ]) await run('INSERT INTO resources VALUES (?,?,?,?,?,?,?)',...row)
    for (const row of [
      [1,'Taller de portafolio digital','Programa piloto UTP','Cupo virtual en el taller de presentación de proyectos.',4,0],
      [2,'Asesoría de empleabilidad','Bolsa universitaria · demo','Sesión de orientación para tu primera práctica profesional.',6,0],
      [3,'Mentoría de excelencia','Programa de reconocimiento · demo','Mentoría para estudiantes reconocidos en tercio superior.',0,1],
      [4,'Acceso a feria de innovación','Comunidad universitaria · demo','Cupo de demostración para presentar un proyecto de tu carrera.',0,0]
    ]) await run('INSERT INTO benefits VALUES (?,?,?,?,?,?)',...row)
    for (const row of [
      [3,'Una comunidad, muchas sedes','Noticia','Abrimos el espacio editorial estudiantil para conectar iniciativas de Trujillo, Chiclayo y el resto de sedes del piloto. Envía tu proyecto y escribe al equipo en Comunidad intersedes para una entrevista.'],
      [3,'Convocatoria de preparación deportiva','Empleo','Convocatoria de demostración para docentes de Ciencias del Deporte, entrenadores y especialistas en fuerza, potencia y preparación física universitaria. Presenta una breve descripción de tu experiencia.'],
      [3,'Becas para deportistas destacados','Oportunidad','Convocatoria de demostración para atletas y estudiantes de talleres autorizados. Describe tu disciplina y tus logros deportivos para registrar tu postulación.'],
      [3,'Feria de proyectos intersedes','Evento','Encuentro de demostración para presentar prototipos, investigaciones y emprendimientos vinculados con la carrera.'],
      [3,'Promoción del mes en UTP Beneficios','Promoción','Consulta los convenios piloto y los canjes disponibles en la sección UTP Beneficios.']
    ]) await run('INSERT INTO articles(author,title,kind,body) VALUES (?,?,?,?)',...row)
    await run("INSERT INTO projects(student,title,kind,body,url) VALUES (1,?,'Proyecto',?,'')",
      'Agenda intersedes','Prototipo que permite organizar tutorías compartidas y recordar las sesiones confirmadas.')
    await run("INSERT INTO portfolio(student,kind,title,body) VALUES (1,'Proyecto','Agenda intersedes','Modelado de casos de uso y prototipo de agenda universitaria.')")
    for (const [index, title] of ['Wushu','Karate','Taekwondo','Básquet','Vóley','Fútbol','Halterofilia'].entries()) {
      const proposed = title === 'Halterofilia'
      await run('INSERT INTO workshops VALUES (?,?,?,?,?,?)',index+1,title,'TRU',proposed?'Propuesto':'Activo',proposed?0:1,16)
    }
    await run("INSERT INTO workshops(title,campus,state,gym_access,capacity) VALUES ('Vóley','CHC','Activo',1,16)")
    await run("INSERT INTO workshop_members VALUES (1,1,'Aprobada')")
    await run("INSERT INTO workshop_members VALUES (5,4,'Pendiente')")
    for (const [campus,day,focus,capacity] of [
      ['TRU',1,'Fuerza y musculación',8],['TRU',3,'Potencia y explosividad',8],
      ['TRU',5,'Preparación física deportiva',10],['CHC',2,'Fuerza y preparación física',8]
    ]) await run('INSERT INTO gym_slots(campus,starts,focus,capacity) VALUES (?,?,?,?)',campus,peruTime(day),focus,capacity)
  })
}
