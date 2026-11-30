import {actions,operations,manager,canEdit,eligibleAthlete} from './pilot.js'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { all, one, run, transaction } from './store.js'
import { ensure, found, str, int, option, id, webUrl } from './http.js'
import { aiAvailable, requestReview, similarity } from './review.js'

const STUDENT = 'student'
const TEACHER = 'teacher'
const modes = ['Virtual','Presencial']
const articleKinds = ['Noticia','Evento','Oportunidad','Promoción','Empleo']
const portfolioKinds = ['Voluntariado','Habilidad blanda','Proyecto','Experiencia académica','Actividad extracurricular','Logro o reconocimiento']
const tutorialPrice = 250
const gradeReward = 5
const topReward = 10
const student = user => ensure(user.role === STUDENT,403,'Este módulo requiere un perfil de estudiante.')
const teacher = user => ensure(user.role === TEACHER,403,'Este módulo requiere un perfil docente.')
const editor = user => ensure(canEdit(user),403,'Este módulo requiere un perfil editorial.')
const roleUser = async (value, role) => found(await one('SELECT id,name,role,campus,career,cycle FROM users WHERE id=? AND role=?',id(value),role),'Usuario no encontrado.')
const person = async value => found(await one('SELECT id,name,role,campus,career,cycle FROM users WHERE id=?',id(value)),'Usuario no encontrado.')
const filter = query => [query.get('campus') || '',query.get('career') || '',query.get('cycle') || '']
const getCampus = async value => found(await one('SELECT id FROM campuses WHERE id=?',str(value,'Sede',1,12)),'Sede no encontrada.').id
const getCareer = async value => found(await one('SELECT id FROM careers WHERE id=?',str(value,'Carrera',1,12)),'Carrera no encontrada.').id
const balance = async uid => (await one('SELECT coalesce(sum(delta),0) AS n FROM ledger WHERE student=?',uid)).n
const addTokens = async (uid,amount,reason,reference) => await run('INSERT INTO ledger(student,delta,reason,ref) VALUES(?,?,?,?)',uid,amount,reason,reference)
const recognized = async uid => Boolean(await one("SELECT 1 FROM ledger WHERE student=? AND ref LIKE 'tercio:%' LIMIT 1",uid))
function overlaps(other,start,minutes) {
  const a=Date.parse(other.starts), b=Date.parse(start)
  return a<b+minutes*60000 && b<a+other.minutes*60000
}
const upNext = start => new Date(start).getTime() > Date.now()
const validateDate = value => {
  const date = str(value,'Fecha',16,20)
  const full = date + ':00-05:00'
  const parsed = new Date(full)
  ensure(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(date) && Number.isFinite(+parsed) &&
    new Date(+parsed-5*3600000).toISOString().slice(0,16) === date && upNext(full),
    400,'Elige una fecha y hora futura de Perú.')
  return full
}
const projectFields = "p.*,u.name author,u.campus,u.career,u.cycle,c.name campus_name,k.name career_name"
const tutorialFields = `t.id,t.teacher,t.request_id,t.title,t.campus,t.career,t.cycle,t.mode,t.starts,t.minutes,t.capacity,t.status,
  CASE WHEN t.teacher=:uid OR (mine.student IS NOT NULL AND t.status IN ('Confirmada','Realizada')) THEN t.place ELSE '' END place,
  u.name teacher_name,c.name campus_name,k.name career_name, (SELECT COUNT(*) FROM tutorial_enrollments e WHERE e.tutorial=t.id) enrolled,
  mine.student IS NOT NULL AS joined`
const tutorialSelect = `SELECT ${tutorialFields} FROM tutorials t JOIN users u ON u.id=t.teacher JOIN campuses c ON c.id=t.campus
  JOIN careers k ON k.id=t.career 
  LEFT JOIN tutorial_enrollments mine ON mine.tutorial=t.id AND mine.student=:uid`
const listTutorials = async (user,query) => {
  const [campus,career,cycle] = filter(query)
  return await all(tutorialSelect + ` WHERE (:campus='' OR t.campus=:campus) AND (:career='' OR t.career=:career)
    AND (:cycle='' OR t.cycle=CAST(:cycle AS SIGNED)) ORDER BY t.starts DESC LIMIT 100`,
    {uid:user.id,campus,career,cycle})
}
const tutorial = async value => found(await one(`SELECT t.*, (SELECT count(*) FROM tutorial_enrollments WHERE tutorial=t.id) enrolled
  FROM tutorials t WHERE t.id=?`,id(value)),'Tutoría no encontrada.')
const accessGym = async user => Boolean(await one(`SELECT 1 FROM athletes WHERE student=?
  UNION ALL SELECT 1 FROM workshop_members m JOIN workshops w ON w.id=m.workshop
  WHERE m.student=? AND m.state='Aprobada' AND w.state='Activo' AND w.gym_access=1 AND w.campus=? LIMIT 1`,
  user.id,user.id,user.campus))
const cohort = async (scope, term) => await all(`
  SELECT u.id,u.name, sum(g.score*g.credits) / sum(g.credits) AS average, count(*) courses
  FROM users u JOIN grades g ON u.id=g.student
  WHERE u.role='student' AND u.campus=? AND u.career=? AND u.cycle=? AND g.term=? AND g.kind='Final'
  GROUP BY u.id ORDER BY average DESC, u.id ASC`,scope.campus,scope.career,scope.cycle,term)
const gradeScope = async (user, value) => {
  const learner = await roleUser(value,STUDENT)
  ensure(learner.campus === user.campus && learner.career === user.career,403,'El estudiante pertenece a otra sede o carrera.')
  return learner
}
async function publicArticle(value) {
  return found(await one(`SELECT a.*, u.name author_name, c.name campus_name, p.id project_id,
    p.title project_title,
    (SELECT count(*) FROM article_views WHERE article=a.id) views,
    (SELECT count(*) FROM ratings WHERE article=a.id) votes,
    (SELECT round(avg(score),1) FROM ratings WHERE article=a.id) rating
    FROM articles a JOIN users u ON u.id=a.author JOIN campuses c ON c.id=u.campus
    LEFT JOIN article_projects ap ON ap.article=a.id LEFT JOIN projects p ON p.id=ap.project
    WHERE a.id=?`,id(value)),'Publicación no encontrada.')
}
const getProject = async value => found(await one(`SELECT ${projectFields} FROM projects p JOIN users u ON u.id=p.student
  JOIN campuses c ON c.id=u.campus JOIN careers k ON k.id=u.career WHERE p.id=?`,id(value)),'Iniciativa no encontrada.')
async function getResource(value) {
  return found(await one('SELECT * FROM resources WHERE id=?',id(value)),'Recurso no encontrado.')
}
const hasResource = async (user,r) => !r.cost || user.role === TEACHER || Boolean(await one('SELECT 1 FROM resource_access WHERE student=? AND resource=?',user.id,r.id))
const groupId=(user,cycle)=>['grupo',user.campus,user.career,cycle].join('-')
async function cohortChannels(user) {
  const cycles=user.role===STUDENT?[{cycle:user.cycle}]:await all("SELECT DISTINCT cycle FROM users WHERE role='student' AND campus=? AND career=?",user.campus,user.career)
  for(const {cycle} of cycles) {
    await run("INSERT IGNORE INTO channels VALUES(?,?,'all',?)",groupId(user,cycle),user.campus+' · '+user.career+' · Ciclo '+cycle,'Espacio de la sede, carrera y ciclo con sus docentes.')
  }
  return cycles.map(({cycle})=>groupId(user,cycle))
}
async function channelFor(user,key) {
  if(key.startsWith('grupo-')) ensure((await cohortChannels(user)).includes(key),403,'Canal de otro grupo.')
  return found(await one("SELECT * FROM channels WHERE id=? AND audience IN ('all',?)",key,user.role),'Canal no disponible.')
}

export async function lookup(user) {
  return {
    user:{id:user.id,name:user.name,email:user.email,role:user.role,editor:canEdit(user),cycle:user.cycle,campus:user.campus,career:user.career},
    campuses:await all('SELECT * FROM campuses ORDER BY name'),careers:await all('SELECT * FROM careers ORDER BY name'),
    balance:user.role === STUDENT ? await balance(user.id) : null,
    ai:aiAvailable
  }
}

export const get = {
  operations,
  async home(user) {
    const news = await all("SELECT id,title,kind,body FROM articles WHERE kind!='Promoción' OR ?='student' ORDER BY id DESC LIMIT 3",user.role)
    if (user.role === STUDENT) return {news,stats:{
      tutorials:(await one("SELECT count(*) n FROM tutorials t JOIN tutorial_enrollments e ON e.tutorial=t.id WHERE e.student=? AND t.status IN ('Abierta','Confirmada') AND LEFT(t.starts,19)>DATE_FORMAT(UTC_TIMESTAMP() - INTERVAL 5 HOUR,'%Y-%m-%dT%H:%i:%s')",user.id)).n,
      tokens:await balance(user.id), recognition:await recognized(user.id)
    }}
    return {news,stats:{
      tutorials:(await one("SELECT count(*) n FROM tutorials WHERE teacher=? AND status IN ('Abierta','Confirmada')",user.id)).n,
      requests:(await one(`SELECT count(*) n FROM requests r JOIN users u ON u.id=r.student
        WHERE u.career=? AND NOT EXISTS (SELECT 1 FROM tutorials t WHERE t.request_id=r.id)`,user.career)).n,
      reviews:(await one('SELECT count(*) n FROM reviews WHERE teacher=?',user.id)).n
    }}
  },
  async directory(user,query) {
    const [campus,career,cycle] = filter(query)
    return await all(`SELECT u.id,u.name,u.role,u.cycle,c.name campus_name,k.name career_name FROM users u
      JOIN campuses c ON c.id=u.campus JOIN careers k ON k.id=u.career
      WHERE (?='' OR u.campus=?) AND (?='' OR u.career=?) AND (?='' OR u.cycle=CAST(? AS SIGNED))
      ORDER BY u.name LIMIT 100`,campus,campus,career,career,cycle,cycle)
  },
  async tutorials(user,query) {
    const list = await listTutorials(user,query)
    const requests = await all(`SELECT r.*,u.name student_name,u.campus,u.career,u.cycle,c.name campus_name,t.id tutorial_id,p.starts preferred
      FROM requests r JOIN users u ON u.id=r.student JOIN campuses c ON c.id=u.campus
      LEFT JOIN request_times p ON p.request_id=r.id LEFT JOIN tutorials t ON t.request_id=r.id WHERE ${user.role===STUDENT?'r.student=?':'u.career=?'}
      ORDER BY r.id DESC LIMIT 100`,user.role===STUDENT?user.id:user.career)
    return {list,requests,rate:tutorialPrice}
  },
  async channels(user,query) {
    const permitted=await cohortChannels(user)
    const catalog = await all("SELECT * FROM channels WHERE audience IN ('all',?) ORDER BY CASE id WHEN 'general' THEN 0 ELSE 1 END,name",user.role)
    const channels=catalog.filter(c=>!c.id.startsWith('grupo-')||permitted.includes(c.id))
    const contacts = await all('SELECT u.id,u.name,u.role,c.name campus_name FROM users u JOIN campuses c ON c.id=u.campus WHERE u.id!=? ORDER BY u.name',user.id)
    const contact = query.get('contact') ? await person(query.get('contact')) : null
    const channel = contact ? null : await channelFor(user,query.get('channel') || channels[0].id)
    const messages = contact
      ? await all(`SELECT m.*,u.name,c.name campus_name FROM messages m JOIN users u ON u.id=m.author JOIN campuses c ON c.id=u.campus
        WHERE m.channel IS NULL AND ((m.author=? AND m.recipient=?) OR (m.author=? AND m.recipient=?)) ORDER BY m.id DESC LIMIT 80`,user.id,contact.id,contact.id,user.id)
      : await all(`SELECT m.*,u.name,c.name campus_name FROM messages m JOIN users u ON u.id=m.author
        JOIN campuses c ON c.id=u.campus WHERE m.channel=? ORDER BY m.id DESC LIMIT 80`,channel.id)
    return {channels,contacts,channel,contact,messages:messages.reverse()}
  },
  async library(user,query) {
    const [,career] = filter(query)
    const q = (query.get('q') || '').trim().slice(0,100)
    const local=await all(`SELECT r.id,r.title,r.description,r.kind,r.career,r.cost,c.name career_name,
      CASE WHEN r.cost=0 OR ?='teacher' OR a.student IS NOT NULL THEN 1 ELSE 0 END AS unlocked
      FROM resources r JOIN careers c ON c.id=r.career LEFT JOIN resource_access a ON a.resource=r.id AND a.student=?
      WHERE (?='' OR r.career=?) AND (?='' OR instr(lower(concat(r.title,' ',r.description)),lower(?))>0) ORDER BY r.id`,
    user.role,user.id,career,career,q,q)
    const sources=await all(`SELECT s.title,s.kind,s.url,s.citation description,c.name career_name,0 cost,1 unlocked
      FROM academic_sources s JOIN careers c ON c.id=s.career WHERE (?='' OR s.career=?) AND INSTR(CONCAT(s.title,' ',s.citation),?)>0 ORDER BY s.title`,career,career,q)
    return [...local,...sources]
  },
  async rewards(user) {
    student(user)
    return {
      history:await all('SELECT term,average,courses,campus,career,cycle FROM cohort_results WHERE student=? ORDER BY term',user.id),
      balance:await balance(user.id), ledger:await all('SELECT delta,reason,created FROM ledger WHERE student=? ORDER BY id DESC LIMIT 120',user.id),
      grades:await all('SELECT term,course,kind,score,credits FROM grades WHERE student=? ORDER BY term DESC, course,kind',user.id),
      recognition:await all('SELECT term,average,tokens,campus,career,cycle FROM cohort_results WHERE student=? ORDER BY term DESC',user.id)
    }
  },
  async grades(user,query) {
    teacher(user)
    const learners = await all("SELECT id,name,cycle FROM users WHERE role='student' AND campus=? AND career=? ORDER BY name",user.campus,user.career)
    const term = query.get('term') || '2026-1'
    const cycle = query.get('cycle') ? int(query.get('cycle'),1,10,'Ciclo') : 6
    const closure = await one('SELECT created FROM cohort_closures WHERE campus=? AND career=? AND cycle=? AND term=?',user.campus,user.career,cycle,term)
    const catalog=await all('SELECT * FROM course_catalog WHERE career=? AND cycle=? ORDER BY title',user.career,cycle)
    const enrollments=await all(`SELECT u.id student,u.name,c.title,c.credits,c.id course_id FROM registrations r JOIN users u ON u.id=r.student
      JOIN course_catalog c ON c.id=r.course_id WHERE r.term=? AND u.career=? AND u.campus=? AND u.cycle=? AND c.career=u.career AND c.cycle=u.cycle ORDER BY u.name,c.title`,term,user.career,user.campus,cycle)
    return {learners:learners.filter(u=>u.cycle===cycle),term,cycle,closure,catalog,enrollments,manages:await manager(user),ranking:await cohort({...user,cycle},term),grades:await all(`SELECT g.*,u.name FROM grades g
      JOIN users u ON u.id=g.student WHERE u.campus=? AND u.career=? AND u.cycle=? AND g.term=? ORDER BY g.id DESC LIMIT 100`,
    user.campus,user.career,cycle,term)}
  },
  async benefits(user) {
    student(user)
    return await all(`SELECT b.*,r.code,v.created used_at,lim.expires,lim.quota,(SELECT COUNT(*) FROM redemptions WHERE benefit=b.id) claimed, ? AS recognized FROM benefits b
      LEFT JOIN benefit_limits lim ON lim.benefit=b.id LEFT JOIN redemptions r ON r.benefit=b.id AND r.student=? LEFT JOIN used_vouchers v ON v.code=r.code ORDER BY b.id`,Number(await recognized(user.id)),user.id)
  },
  async news(user,query) {
    const kind = query.get('kind') || ''
    const articles = await all("SELECT id FROM articles WHERE (?='' OR kind=?) AND (kind!='Promoción' OR ?='student') ORDER BY id DESC LIMIT 100",kind,kind,user.role)
      
    const posts = []
    for (const item of articles) posts.push({...await publicArticle(item.id),
        myScore:(await one('SELECT score FROM ratings WHERE article=? AND reader=?',item.id,user.id))?.score || 0,
        applied:Boolean(await one('SELECT 1 FROM applications WHERE article=? AND applicant=?',item.id,user.id))})
    const applications = canEdit(user) ? await all(`SELECT a.*,u.name,c.name campus_name,n.title FROM applications a
      JOIN articles n ON n.id=a.article JOIN users u ON u.id=a.applicant JOIN campuses c ON c.id=u.campus
      WHERE n.author=? ORDER BY a.id DESC LIMIT 100`,user.id) : []
    const channelRating=await one('SELECT COUNT(*) votes,ROUND(AVG(score),2) score FROM ratings')
    const team=await all(`SELECT u.name,COUNT(DISTINCT a.id) stories,COUNT(r.score) votes,ROUND(AVG(r.score),2) score FROM users u
      LEFT JOIN articles a ON a.author=u.id LEFT JOIN ratings r ON r.article=a.id
      WHERE u.editor=1 AND u.role='student' AND u.career IN ('COM','MAR') GROUP BY u.id ORDER BY u.name`)
    return {channelRating,team,posts,applications,project:canEdit(user) && query.get('project') ? await getProject(query.get('project')) : null}
  },
  async projects(user,query) {
    if (query.get('id')) return [await getProject(query.get('id'))]
    const [campus,career,cycle] = filter(query)
    return await all(`SELECT ${projectFields} FROM projects p JOIN users u ON u.id=p.student JOIN campuses c ON c.id=u.campus
      JOIN careers k ON k.id=u.career WHERE (?='' OR u.campus=?) AND (?='' OR u.career=?) AND (?='' OR u.cycle=CAST(? AS SIGNED))
      ORDER BY p.id DESC LIMIT 100`,campus,campus,career,career,cycle,cycle)
  },
  async profile(user,query) {
    const learner = query.get('student') ? await roleUser(query.get('student'),STUDENT) : user
    student(learner)
    return {learner:await one(`SELECT u.id,u.name,u.bio,u.cycle,c.name campus_name,k.name career_name FROM users u
      JOIN campuses c ON c.id=u.campus JOIN careers k ON k.id=u.career WHERE u.id=?`,learner.id),
      items:await all('SELECT id,kind,title,body FROM portfolio WHERE student=? ORDER BY id DESC',learner.id),
      recognition:await recognized(learner.id), own:user.id===learner.id, kinds:portfolioKinds}
  },
  async sports(user,query) {
    const campus = query.get('campus') || user.campus
    const workshops = await all(`SELECT w.*,m.state my_state, c.name campus_name,
      (SELECT count(*) FROM workshop_members WHERE workshop=w.id AND state='Aprobada') enrolled
      FROM workshops w JOIN campuses c ON c.id=w.campus LEFT JOIN workshop_members m ON m.workshop=w.id AND m.student=?
      WHERE w.campus=? ORDER BY w.id`,user.id,campus)
    const slots = await all(`SELECT s.*, b.student IS NOT NULL booked,
      (SELECT count(*) FROM gym_bookings WHERE slot=s.id) reserved
      FROM gym_slots s LEFT JOIN gym_bookings b ON b.slot=s.id AND b.student=? WHERE s.campus=? ORDER BY s.starts`,user.id,campus)
    const management = user.role===TEACHER && campus===user.campus
    return {campus,workshops,slots,eligible:user.role===STUDENT && campus===user.campus && await accessGym(user),
      pending:management?await all(`SELECT u.id,u.name,w.id workshop,w.title FROM workshop_members m JOIN users u ON u.id=m.student
        JOIN workshops w ON w.id=m.workshop WHERE w.campus=? AND m.state='Pendiente' ORDER BY w.id,u.name`,campus):[],
      learners:management?await all(`SELECT u.id,u.name,a.student IS NOT NULL athlete FROM users u LEFT JOIN athletes a ON a.student=u.id
        WHERE u.role='student' AND u.campus=? ORDER BY u.name`,campus):[]}
  },
  async review(user) {
    teacher(user)
    return {ai:aiAvailable,list:(await all('SELECT r.id,r.title,r.result,r.created,n.feedback FROM reviews r LEFT JOIN review_notes n ON n.review_id=r.id WHERE r.teacher=? ORDER BY r.id DESC LIMIT 40',user.id))
      .map(item=>({...item,result:JSON.parse(item.result)}))}
  }
}

export const post = {
  ...actions,
  async gymSlot(user,b) {
    ensure(await manager(user),403,'Se requiere coordinación.')
    await transaction(async()=>{
      const start=validateDate(b.starts)
      const slots=await all('SELECT starts,60 minutes FROM gym_slots WHERE campus=?',user.campus)
      ensure(!slots.some(slot=>overlaps(slot,start,60)),409,'El gimnasio de tu sede ya tiene un turno de una hora en ese horario.')
      await run('INSERT INTO gym_slots(campus,starts,focus,capacity) VALUES(?,?,?,?)',user.campus,start,str(b.focus,'Entrenamiento',3,120),int(b.capacity,1,100,'Aforo'))
    })
    return 'Turno publicado para tu sede.'
  },
  async offer(user,b) {
    ensure(await manager(user),403,'Se requiere coordinación.')
    await transaction(async()=>{
      const expiry=b.expires?str(b.expires,'Vigencia',10,10):null
      if(expiry) ensure(/^\d{4}-\d{2}-\d{2}$/.test(expiry) && Number.isFinite(Date.parse(expiry)) && new Date(expiry).toISOString().startsWith(expiry),400,'Fecha de vigencia inválida.')
      const quota=b.quota?int(b.quota,1,100000,'Cupos'):null
      const row=await run('INSERT INTO benefits(title,partner,description,cost,top_only) VALUES(?,?,?,?,?)',
        str(b.title,'Beneficio',3,120),str(b.partner,'Entidad',3,160),str(b.description,'Condiciones',10,1500),int(b.cost,0,5000,'Tokens'),b.exclusive==='yes'?1:0)
      await run('INSERT INTO benefit_limits VALUES(?,?,?)',row.insertId,expiry,quota)
    })
    return 'Convenio publicado para estudiantes.'
  },
  async tutorialRequest(user,b) {
    student(user)
    await transaction(async()=>{
      const request=await run('INSERT INTO requests(student,topic,mode,details) VALUES (?,?,?,?)',user.id,str(b.topic,'Tema',3,120),
      option(b.mode,modes,'Modalidad'),str(b.details,'Detalle',5,1200))
      if(b.preferred) await run('INSERT INTO request_times VALUES(?,?)',request.insertId,validateDate(b.preferred))
    })
    return 'Solicitud enviada al equipo docente de tu carrera.'
  },
  async tutorialCreate(user,b) {
    teacher(user)
    const request = b.request ? found(await one(`SELECT r.*,u.campus,u.career,u.cycle FROM requests r JOIN users u ON u.id=r.student
      WHERE r.id=? AND u.career=?`,id(b.request),user.career),'Solicitud no encontrada.') : null
    const campus = await getCampus(b.campus)
    const career = user.career
    const cycle = int(b.cycle,1,10,'Ciclo')
    const mode = option(b.mode,modes,'Modalidad')
    ensure(!request || (request.campus===campus && request.cycle===cycle && request.mode===mode),400,
      'Usa la sede, ciclo y modalidad de la solicitud seleccionada.')
    const place = mode==='Virtual' ? webUrl(b.place,'Enlace de la sesión') : str(b.place,'Aula o ubicación',3,180)
    await transaction(async () => {
      ensure(!request || !await one('SELECT id FROM tutorials WHERE request_id=?',request.id),409,'La solicitud ya tiene una sesión.')
      const start=validateDate(b.starts)
      const minutes=option(Number(b.minutes),[60,120,180],'Duración')
      const others=await all("SELECT starts,minutes FROM tutorials WHERE teacher=? AND status IN ('Abierta','Confirmada')",user.id)
      ensure(!others.some(t=>overlaps(t,start,minutes)),409,'Ya tienes una tutoría programada en ese horario.')
      await run(`INSERT INTO tutorials(teacher,request_id,title,campus,career,cycle,mode,starts,minutes,capacity,place)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)`,user.id,request?.id || null,str(b.title,'Título',3,120),campus,career,cycle,mode,
        start,minutes,int(b.capacity,8,50,'Aforo'),place)
    })
    return 'Tutoría publicada.'
  },
  async tutorialJoin(user,b) {
    student(user)
    const join = option(b.action,['join','leave'],'Acción') === 'join'
    return await transaction(async () => {
      const t = await tutorial(b.id)
      ensure(['Abierta','Confirmada'].includes(t.status) && upNext(t.starts),409,'Las inscripciones para esta sesión cerraron.')
      const joined = await one('SELECT 1 FROM tutorial_enrollments WHERE tutorial=? AND student=?',t.id,user.id)
      if (join && !joined) {
        const others=await all(`SELECT t.starts,t.minutes FROM tutorials t JOIN tutorial_enrollments e ON e.tutorial=t.id
          WHERE e.student=? AND t.status IN ('Abierta','Confirmada')`,user.id)
        ensure(!others.some(other=>overlaps(other,t.starts,t.minutes)),409,'Tienes otra tutoría en ese horario.')
        ensure(t.enrolled<t.capacity,409,'La tutoría está llena.')
        await run('INSERT INTO tutorial_enrollments VALUES (?,?)',t.id,user.id)
      }
      if (!join && joined) await run('DELETE FROM tutorial_enrollments WHERE tutorial=? AND student=?',t.id,user.id)
      const count = t.enrolled + (join && !joined ? 1 : !join && joined ? -1 : 0)
      await run('UPDATE tutorials SET status=? WHERE id=?',count>=8?'Confirmada':'Abierta',t.id)
      return join ? 'Inscripción registrada.' : 'Inscripción retirada.'
    })
  },
  async tutorialState(user,b) {
    teacher(user)
    const target = option(b.status,['Realizada','Cancelada'],'Estado')
    await transaction(async () => {
      const t = await tutorial(b.id)
      ensure(t.teacher===user.id,403,'Solo el docente organizador puede actualizar esta sesión.')
      ensure(['Abierta','Confirmada'].includes(t.status),409,'La sesión ya se cerró.')
      if (target==='Realizada') ensure(t.enrolled>=8 && Date.now() >= +new Date(t.starts)+t.minutes*60000,
        409,'La sesión debe haber terminado y contar con 8 inscritos o más.')
      await run('UPDATE tutorials SET status=? WHERE id=?',target,t.id)
    })
    return 'Estado actualizado.'
  },
  async message(user,b) {
    const body = str(b.body,'Mensaje',1,1500)
    if (b.contact) {
      const contact = await person(b.contact)
      ensure(contact.id!==user.id,400,'Selecciona otra persona.')
      await run('INSERT INTO messages(author,recipient,body) VALUES (?,?,?)',user.id,contact.id,body)
    } else {
      const channel = await channelFor(user,str(b.channel,'Canal',1,30))
      await run('INSERT INTO messages(author,channel,body) VALUES (?,?,?)',user.id,channel.id,body)
    }
    return 'Mensaje enviado.'
  },
  async unlock(user,b) {
    student(user)
    await transaction(async () => {
      const resource = await getResource(b.id)
      if (await hasResource(user,resource)) return
      ensure(await balance(user.id)>=resource.cost,409,'Tu saldo es insuficiente.')
      await run('INSERT INTO resource_access VALUES (?,?)',user.id,resource.id)
      await addTokens(user.id,-resource.cost,'Biblioteca · '+resource.title,'resource:'+resource.id)
    })
    return 'Recurso disponible en tu biblioteca.'
  },
  async redeem(user,b) {
    student(user)
    return await transaction(async () => {
      const offer = found(await one('SELECT * FROM benefits WHERE id=?',id(b.id)),'Beneficio no encontrado.')
      const previous = await one('SELECT code FROM redemptions WHERE student=? AND benefit=?',user.id,offer.id)
      if (previous) return 'Tu código es '+previous.code+'.'
      const limit=await one(`SELECT expires<DATE(UTC_TIMESTAMP()-INTERVAL 5 HOUR) expired,quota FROM benefit_limits WHERE benefit=?`,offer.id)
      ensure(!limit?.expired,409,'El convenio venció.')
      if(limit?.quota) {
        const {n}=await one('SELECT COUNT(*) n FROM redemptions WHERE benefit=?',offer.id)
        ensure(n<limit.quota,409,'El beneficio agotó sus cupos.')
      }
      ensure(!offer.top_only || await recognized(user.id),403,'Beneficio reservado para estudiantes del tercio superior.')
      ensure(await balance(user.id)>=offer.cost,409,'Tu saldo es insuficiente.')
      const code = 'UTP-' + randomBytes(6).toString('hex').toUpperCase()
      await run('INSERT INTO redemptions VALUES (?,?,?)',user.id,offer.id,code)
      if (offer.cost) await addTokens(user.id,-offer.cost,'Canje · '+offer.title,'benefit:'+offer.id)
      return 'Canje registrado. Tu código es '+code+'.'
    })
  },
  async grade(user,b) {
    teacher(user)
    const learner = await gradeScope(user,b.student)
    const term = str(b.term,'Periodo',6,6)
    ensure(/^20\d\d-[12]$/.test(term),400,'Usa el formato 2026-1 o 2026-2.')
    const kind = option(b.kind,['Parcial','Final'],'Evaluación')
    const score = b.score === '' || b.score === null || !['string','number'].includes(typeof b.score) ? NaN : Number(b.score)
    ensure(Number.isFinite(score) && score>=0 && score<=20,400,'La nota debe estar entre 0 y 20.')
    return await transaction(async () => {
      ensure(!await one('SELECT 1 FROM cohort_closures WHERE campus=? AND career=? AND cycle=? AND term=?',
        user.campus,user.career,learner.cycle,term),409,'El periodo de este grupo está cerrado.')
      const course=found(await one(`SELECT c.title,c.credits FROM registrations r JOIN course_catalog c ON c.id=r.course_id
        WHERE r.student=? AND r.term=? AND c.title=? AND c.career=? AND c.cycle=?`,learner.id,term,str(b.course,'Curso',3,120),learner.career,learner.cycle),'El estudiante debe estar matriculado en ese curso y periodo.')
      const {title:displayCourse,credits}=course
      ensure(!await one('SELECT 1 FROM grades WHERE student=? AND term=? AND course=? AND kind=?',learner.id,term,displayCourse,kind),
        409,'Esa evaluación ya está registrada.')
      const grade = await run('INSERT INTO grades(student,teacher,term,course,kind,score,credits) VALUES (?,?,?,?,?,?,?)',
        learner.id,user.id,term,displayCourse,kind,score,credits)
      if (score>17) await addTokens(learner.id,gradeReward,kind+' · '+displayCourse,'grade:'+grade.insertId)
      return score>17?'Nota registrada y 5 tokens acreditados.':'Nota registrada.'
    })
  },
  async closeCohort(user,b) {
    teacher(user)
    const term = str(b.term,'Periodo',6,6)
    ensure(/^20\d\d-[12]$/.test(term),400,'Usa el formato 2026-1 o 2026-2.')
    const cycle = int(b.cycle,1,10,'Ciclo')
    return await transaction(async () => {
      ensure(!await one('SELECT 1 FROM cohort_closures WHERE campus=? AND career=? AND cycle=? AND term=?',
        user.campus,user.career,cycle,term),409,'El periodo de este grupo ya está cerrado.')
      const incomplete=await one(`SELECT u.id FROM users u WHERE u.campus=? AND u.career=? AND u.cycle=? AND u.role='student' AND (
        NOT EXISTS(SELECT 1 FROM registrations r WHERE r.student=u.id AND r.term=?) OR
        EXISTS(SELECT 1 FROM registrations r JOIN course_catalog c ON c.id=r.course_id WHERE r.student=u.id AND r.term=?
          AND NOT EXISTS(SELECT 1 FROM grades g WHERE g.student=u.id AND g.term=r.term AND g.course=c.title AND g.kind='Final' AND g.credits=c.credits)) OR
        EXISTS(SELECT 1 FROM grades g WHERE g.student=u.id AND g.term=? AND g.kind='Final' AND NOT EXISTS(
          SELECT 1 FROM registrations r JOIN course_catalog c ON c.id=r.course_id WHERE r.student=u.id AND r.term=g.term AND c.title=g.course AND c.credits=g.credits)))
        LIMIT 1`,user.campus,user.career,cycle,term,term,term)
      ensure(!incomplete,409,'Revisa las matrículas y completa todas las notas finales del grupo antes de cerrar.')
      const ranking = await cohort({...user,cycle},term)
      const registered = (await one("SELECT count(*) n FROM users WHERE role='student' AND campus=? AND career=? AND cycle=?",
        user.campus,user.career,cycle)).n
      ensure(ranking.length>=3 && ranking.length===registered,409,'Se requieren al menos 3 estudiantes y una nota final para cada integrante del grupo.')
      const cutoff = ranking[Math.ceil(ranking.length/3)-1].average
      const winners = ranking.filter(item=>item.average >= cutoff - 1e-9)
      await run('INSERT INTO cohort_closures(campus,career,cycle,term,teacher) VALUES (?,?,?,?,?)',user.campus,user.career,cycle,term,user.id)
      for(const item of ranking) await run('INSERT INTO cohort_results(student,campus,career,cycle,term,average,courses,tokens) VALUES(?,?,?,?,?,?,?,?)',
        item.id,user.campus,user.career,cycle,term,item.average,item.courses,item.average>=cutoff-1e-9?topReward:0)
      for (const item of winners) await addTokens(item.id,topReward,'Tercio superior · '+term,'tercio:'+user.campus+':'+user.career+':'+cycle+':'+term)
      return 'Grupo cerrado. '+winners.length+' estudiantes reconocidos.'
    })
  },
  async article(user,b) {
    editor(user)
    const project = b.project ? await getProject(b.project) : null
    await transaction(async () => {
      const article = await run('INSERT INTO articles(author,title,kind,body) VALUES (?,?,?,?)',user.id,str(b.title,'Título',4,130),
        option(b.kind,articleKinds,'Categoría'),str(b.body,'Contenido',15,3500))
      if(b.scholarship==='yes') {
        ensure(b.kind==='Oportunidad',400,'La beca debe publicarse como oportunidad.')
        // Coordinación adjudica el incentivo fijo del piloto.
        await run('INSERT INTO sport_scholarships VALUES(?,8)',article.insertId)
      }
      if (project) await run('INSERT INTO article_projects VALUES (?,?)',article.insertId,project.id)
    })
    return 'Publicación visible para la comunidad.'
  },
  async viewArticle(user,b) {
    const article = await publicArticle(b.id)
    ensure(article.kind!=='Promoción' || user.role===STUDENT,403,'Promoción exclusiva para estudiantes.')
    await run('INSERT IGNORE INTO article_views VALUES (?,?)',article.id,user.id)
    return 'Lectura registrada.'
  },
  async rate(user,b) {
    const article = await publicArticle(b.id)
    ensure(article.kind!=='Promoción' || user.role===STUDENT,403,'Promoción exclusiva para estudiantes.')
    ensure(article.author!==user.id,403,'La valoración se registra desde otra cuenta.')
    await run(`INSERT INTO ratings VALUES (?,?,?) ON DUPLICATE KEY UPDATE score=?`,
      article.id,user.id,int(b.score,1,5,'Valoración'),Number(b.score))
    return 'Valoración registrada.'
  },
  async apply(user,b) {
    const article = await publicArticle(b.id)
    ensure(article.kind!=='Promoción' || user.role===STUDENT,403,'Promoción exclusiva para estudiantes.')
    ensure(['Empleo','Oportunidad'].includes(article.kind) && article.author!==user.id,403,'La publicación no admite esta postulación.')
    if(await one('SELECT 1 FROM sport_scholarships WHERE article=?',article.id))
      ensure(user.role===STUDENT && await eligibleAthlete(user.id),403,'Beca reservada a deportistas acreditados o de talleres autorizados.')
    const text = str(b.body,'Presentación',15,1500)
    const outcome = await run('INSERT IGNORE INTO applications(article,applicant,body) VALUES (?,?,?)',article.id,user.id,text)
    ensure(outcome.affectedRows,409,'Ya registraste una postulación.')
    return 'Postulación registrada para el equipo editorial.'
  },
  async project(user,b) {
    student(user)
    await run('INSERT INTO projects(student,title,kind,body,url) VALUES (?,?,?,?,?)',user.id,str(b.title,'Título',3,120),
      option(b.kind,['Proyecto','Emprendimiento'],'Tipo'),str(b.body,'Descripción',10,2000),webUrl(b.url,'Enlace de demostración',true))
    return 'Iniciativa publicada para la comunidad.'
  },
  async bio(user,b) {
    student(user)
    await run('UPDATE users SET bio=? WHERE id=?',str(b.bio,'Presentación',0,800),user.id)
    return 'Presentación guardada.'
  },
  async portfolio(user,b) {
    student(user)
    await run('INSERT INTO portfolio(student,kind,title,body) VALUES (?,?,?,?)',user.id,option(b.kind,portfolioKinds,'Tipo'),
      str(b.title,'Título',3,120),str(b.body,'Descripción',5,1500))
    return 'Experiencia añadida.'
  },
  async removePortfolio(user,b) {
    student(user)
    ensure((await run('DELETE FROM portfolio WHERE id=? AND student=?',id(b.id),user.id)).affectedRows,404,'Experiencia no encontrada.')
    return 'Experiencia retirada.'
  },
  async workshopJoin(user,b) {
    student(user)
    const w = found(await one('SELECT * FROM workshops WHERE id=?',id(b.id)),'Taller no encontrado.')
    ensure(w.campus===user.campus && w.state==='Activo',403,'El taller debe estar activo en tu sede.')
    const result = await run("INSERT IGNORE INTO workshop_members VALUES (?,?,'Pendiente')",w.id,user.id)
    return result.affectedRows?'Solicitud de taller registrada.':'Ya registraste una solicitud para este taller.'
  },
  async workshopApprove(user,b) {
    teacher(user)
    return await transaction(async () => {
      const w = found(await one('SELECT * FROM workshops WHERE id=?',id(b.workshop)),'Taller no encontrado.')
      ensure(w.campus===user.campus && w.state==='Activo',403,'El taller debe estar activo en tu sede.')
      const pending = found(await one('SELECT state FROM workshop_members WHERE workshop=? AND student=?',w.id,id(b.student)),'Solicitud no encontrada.')
      if (pending.state==='Aprobada') return 'Solicitud aprobada.'
      const total = (await one("SELECT count(*) n FROM workshop_members WHERE workshop=? AND state='Aprobada'",w.id)).n
      ensure(total<w.capacity,409,'El taller alcanzó su aforo.')
      await run("UPDATE workshop_members SET state='Aprobada' WHERE workshop=? AND student=?",w.id,id(b.student))
      return 'Solicitud aprobada.'
    })
  },
  async athlete(user,b) {
    teacher(user)
    const learner = await roleUser(b.student,STUDENT)
    ensure(learner.campus===user.campus,403,'El estudiante pertenece a otra sede.')
    await run('INSERT IGNORE INTO athletes VALUES (?,?)',learner.id,user.id)
    return 'Acreditación deportiva registrada.'
  },
  async gym(user,b) {
    student(user)
    const book = option(b.action,['join','leave'],'Acción')==='join'
    return await transaction(async () => {
      const slot = found(await one('SELECT * FROM gym_slots WHERE id=?',id(b.id)),'Turno no encontrado.')
      ensure(slot.campus===user.campus && upNext(slot.starts),409,'El turno debe estar vigente y pertenecer a tu sede.')
      if (!book) {
        ensure(!await one('SELECT 1 FROM gym_attendance WHERE slot=? AND student=?',slot.id,user.id),409,'Tu ingreso ya fue registrado.')
        await run('DELETE FROM gym_bookings WHERE slot=? AND student=?',slot.id,user.id)
        return 'Reserva cancelada.'
      }
      ensure(await accessGym(user),403,'Se requiere acreditación deportiva o aprobación en un taller autorizado.')
      if (await one('SELECT 1 FROM gym_bookings WHERE slot=? AND student=?',slot.id,user.id)) return 'Reserva registrada.'
      const total = (await one('SELECT count(*) n FROM gym_bookings WHERE slot=?',slot.id)).n
      ensure(total<slot.capacity,409,'El turno alcanzó su aforo.')
      await run('INSERT INTO gym_bookings VALUES (?,?)',slot.id,user.id)
      return 'Reserva registrada.'
    })
  },
  async review(user,b) {
    teacher(user)
    const title = str(b.title,'Título',3,140)
    const text = str(b.text,'Trabajo',25,14000)
    const reference = str(b.reference,'Fuente',0,14000)
    const useAI = b.ai===true
    ensure(useAI || reference.length>=25,400,'Agrega una fuente con al menos 25 caracteres para comparar localmente.')
    ensure(!useAI || aiAvailable,503,'Configura la API de IA en el servidor para usar esta función.')
    const result = similarity(text,reference)
    result.ai = ''
    result.aiError = false
    if (useAI) {
      try { result.ai = await requestReview(text,reference,result) } catch { result.aiError = true }
    }
    await run('INSERT INTO reviews(teacher,title,result) VALUES (?,?,?)',user.id,title,JSON.stringify(result))
    return result.aiError?'Revisión guardada. La API de IA no respondió.':'Revisión guardada.'
  }
}

export async function pdfFor(user,value) {
  const resource = await getResource(value)
  ensure(await hasResource(user,resource),403,'Desbloquea este recurso para descargarlo.')
  return {file:resource.file_name,content:readFileSync(new URL('../resources/'+resource.file_name,import.meta.url))}
}
