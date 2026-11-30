import {all,one,run,transaction} from './store.js'
import {ensure,found,id,str,int,option,webUrl} from './http.js'

export const canEdit = u => u.role==='student' && Boolean(u.editor) && ['COM','MAR'].includes(u.career)
export async function manager(user) {
  return Boolean(await one('SELECT user_id FROM campus_managers WHERE user_id=?',user.id))
}

export async function upgradePilot() {
  await transaction(async()=>{
    if (await one('SELECT version_id FROM pilot_updates WHERE version_id=2')) return
    // Course enrollment is separate from historical grades, including records from earlier releases.
    for (const [career,cycle,title,credits] of [
      ['SIS',6,'Teoría de sistemas',4],['SIS',6,'Javascript avanzado',3],
      ['SIS',7,'Análisis y diseño de sistemas de información',4],['SIS',7,'Gestión de proyectos',3],
      ['COM',6,'Periodismo digital',3],['MAR',6,'Investigación de mercados',3]
    ]) await run('INSERT IGNORE INTO course_catalog(career,cycle,title,credits) VALUES(?,?,?,?)',career,cycle,title,credits)
    for (const term of ['2026-1','2026-2']) {
      await run(`INSERT IGNORE INTO registrations(student,term,course_id)
        SELECT u.id,?,c.id FROM users u JOIN course_catalog c ON c.career=u.career AND c.cycle=u.cycle
        WHERE u.role='student' AND u.email LIKE '%@demo.utp.test'`,term)
    }
    await run("INSERT INTO campus_managers SELECT id FROM users WHERE email IN ('docente@demo.utp.test','docente2@demo.utp.test')")
    await run("INSERT INTO sport_scholarships SELECT id,8 FROM articles WHERE title='Becas para deportistas destacados'")
    for (const [title,kind,citation,url] of [
      ['Scikit-learn: Machine Learning in Python','Artículo científico','Pedregosa et al. (2011). Journal of Machine Learning Research, 12, 2825–2830. PDF del editor.','https://www.jmlr.org/papers/volume12/pedregosa11a/pedregosa11a.pdf'],
      ['Aplicación web de inteligencia de negocios para gestionar documentos de titulación','Tesis UTP','UTP (2022). Tesis de grado sobre la gestión de documentos de titulación. Registro institucional 6272.','https://hdl.handle.net/20.500.12867/6272'],
      ['Sistema web para la gestión y control de préstamos de equipos informáticos','Proyecto de investigación','UTP (2025). Trabajo sobre una universidad pública de Barranca. Registro institucional 14183.','https://hdl.handle.net/20.500.12867/14183']
    ]) await run("INSERT INTO academic_sources(title,kind,career,citation,url) VALUES(?,?,'SIS',?,?)",title,kind,citation,url)
    // Preserve earlier closures when the cohort and its grades can still be matched.
    await run(`INSERT IGNORE INTO cohort_results(student,campus,career,cycle,term,average,courses,tokens)
      SELECT g.student,c.campus,c.career,c.cycle,c.term,SUM(g.score*g.credits)/SUM(g.credits),COUNT(*),COALESCE(MAX(l.delta),0)
      FROM cohort_closures c JOIN users u ON u.campus=c.campus AND u.career=c.career AND u.cycle=c.cycle
      JOIN grades g ON g.student=u.id AND g.term=c.term AND g.kind='Final' LEFT JOIN ledger l ON l.student=u.id
      AND l.ref=CONCAT('tercio:',c.campus,':',c.career,':',c.cycle,':',c.term)
      GROUP BY g.student,c.campus,c.career,c.cycle,c.term`)
    await run('INSERT INTO pilot_updates VALUES (2)')
  })
}

export const actions = {
  async confirmPayment(user,b) {
    ensure(await manager(user),403,'Se requiere coordinación.')
    return transaction(async()=>{
      const t=found(await one(`SELECT t.id,t.minutes FROM tutorials t JOIN tutorial_enrollments e ON e.tutorial=t.id
        WHERE t.id=? AND e.student=? AND t.status='Realizada' AND t.campus=?`,id(b.tutorial),id(b.student),user.campus),'Inscripción de sesión realizada no encontrada.')
      const ref=str(b.reference,'Comprobante',4,100)
      ensure(!await one('SELECT 1 FROM tutorial_payments WHERE (tutorial=? AND student=?) OR reference_code=?',t.id,id(b.student),ref),409,'Ya existe un cobro para esta inscripción o comprobante.')
      await run('INSERT INTO tutorial_payments(tutorial,student,manager,reference_code,cents) VALUES(?,?,?,?,?)',t.id,id(b.student),user.id,ref,t.minutes*250/60)
      return 'Cobro externo conciliado.'
    })
  },
  async checkIn(user,b) {
    ensure(await manager(user),403,'Se requiere coordinación.')
    const uid=id(b.student), slot=id(b.slot)
    return transaction(async()=>{
      const booking=found(await one(`SELECT s.starts FROM gym_bookings b JOIN gym_slots s ON s.id=b.slot JOIN users u ON u.id=b.student
        WHERE b.student=? AND b.slot=? AND s.campus=? AND u.campus=s.campus`,uid,slot,user.campus),'Reserva no encontrada en tu sede.')
      const elapsed=Date.now()-Date.parse(booking.starts)
      ensure(elapsed>=-15*60000 && elapsed<=60*60000,409,'El ingreso se registra desde 15 minutos antes hasta 60 minutos después del inicio.')
      ensure(await eligibleAthlete(uid),403,'Acceso deportivo pendiente de autorización.')
      const r=await run('INSERT IGNORE INTO gym_attendance(slot,student,manager) VALUES(?,?,?)',slot,uid,user.id)
      return r.affectedRows?'Ingreso registrado.':'Ingreso ya registrado.'
    })
  },
  async workshop(user,b) {
    ensure(await manager(user),403,'Se requiere coordinación.')
    const title=str(b.title,'Disciplina',2,120)
    const state=option(b.state,['Activo','Propuesto'],'Estado')
    return transaction(async()=>{
      const existing=await one('SELECT id FROM workshops WHERE campus=? AND title=?',user.campus,title)
      const capacity=int(b.capacity,1,200,'Aforo')
      if(existing) {
        const {n}=await one("SELECT COUNT(*) n FROM workshop_members WHERE workshop=? AND state='Aprobada'",existing.id)
        ensure(capacity>=n,409,'El aforo debe cubrir las inscripciones aprobadas.')
        await run('UPDATE workshops SET state=?,gym_access=?,capacity=? WHERE id=?',state,b.gym==='yes'?1:0,capacity,existing.id)
      } else await run('INSERT INTO workshops(title,campus,state,gym_access,capacity) VALUES(?,?,?,?,?)',title,user.campus,state,b.gym==='yes'?1:0,capacity)
      return 'Taller actualizado en tu sede.'
    })
  },
  async source(user,b) {
    ensure(user.role==='teacher',403,'Se requiere un docente.')
    await run('INSERT INTO academic_sources(title,kind,career,citation,url) VALUES(?,?,?,?,?)',
      str(b.title,'Título',3,220),option(b.kind,['Artículo científico','Tesis UTP','Proyecto de investigación'],'Tipo'),
      user.career,str(b.citation,'Referencia',8,500),webUrl(b.url,'Fuente'))
    return 'Fuente incorporada a la biblioteca de tu carrera.'
  },
  async reviewNote(user,b) {
    found(await one('SELECT id FROM reviews WHERE id=? AND teacher=?',id(b.id),user.id))
    const feedback=str(b.feedback,'Dictamen docente',5,1000)
    await run('INSERT INTO review_notes VALUES(?,?) ON DUPLICATE KEY UPDATE feedback=?',id(b.id),feedback,feedback)
    return 'Dictamen docente guardado.'
  },
  async course(user,b) {
    ensure(await manager(user),403,'Se requiere coordinación.')
    await run('INSERT IGNORE INTO course_catalog(career,cycle,title,credits) VALUES(?,?,?,?)',
      user.career,int(b.cycle,1,10,'Ciclo'),str(b.title,'Curso',3,120),int(b.credits,1,10,'Créditos'))
    return 'Curso disponible en el catálogo.'
  },
  async enrollCourse(user,b) {
    ensure(await manager(user),403,'Se requiere coordinación.')
    const term=str(b.term,'Periodo',6,6)
    ensure(/^20\d\d-[12]$/.test(term),400,'Periodo no válido.')
    return transaction(async()=>{
      const match=found(await one(`SELECT u.id,u.cycle,c.id course FROM users u JOIN course_catalog c ON c.career=u.career AND c.cycle=u.cycle
        WHERE u.id=? AND c.id=? AND u.campus=? AND u.career=? AND u.role='student'`,id(b.student),id(b.course_id),user.campus,user.career),'Selecciona un curso de la carrera y ciclo del estudiante.')
      ensure(!await one('SELECT 1 FROM cohort_closures WHERE campus=? AND career=? AND cycle=? AND term=?',user.campus,user.career,match.cycle,term),409,'Grupo cerrado.')
      await run('INSERT IGNORE INTO registrations VALUES(?,?,?)',match.id,term,match.course)
      return 'Matrícula registrada.'
    })
  },
  async decision(user,b) {
    ensure(await manager(user),403,'Se requiere coordinación de sede.')
    return transaction(async()=>{
      const app=found(await one(`SELECT a.id,a.applicant,n.title,s.award_tokens FROM applications a JOIN users u ON u.id=a.applicant
        JOIN articles n ON n.id=a.article LEFT JOIN sport_scholarships s ON s.article=n.id WHERE a.id=? AND u.campus=?`,id(b.id),user.campus))
      ensure(!await one('SELECT 1 FROM application_decisions WHERE application_id=?',app.id),409,'La postulación ya fue resuelta.')
      const outcome=option(b.outcome,['Seleccionada','Descartada'],'Resultado')
      await run('INSERT INTO application_decisions(application_id,reviewer,outcome,feedback) VALUES(?,?,?,?)',app.id,user.id,outcome,str(b.feedback,'Motivo',5,600))
      if(outcome==='Seleccionada' && app.award_tokens!==null) {
        ensure(await eligibleAthlete(app.applicant),409,'El estudiante requiere acreditación deportiva.')
        await run("INSERT INTO portfolio(student,kind,title,body) VALUES(?,'Logro o reconocimiento',?,'Beca deportiva adjudicada por coordinación de sede.')",app.applicant,app.title)
        if(app.award_tokens) await run("INSERT INTO ledger(student,delta,reason,ref) VALUES(?,?,'Reconocimiento deportivo',?)",app.applicant,app.award_tokens,'beca:'+app.id)
      }
      return 'Decisión registrada y disponible para la persona postulante.'
    })
  },
  async sportResult(user,b) {
    ensure(await manager(user),403,'Se requiere coordinación deportiva.')
    const student=id(b.student)
    found(await one("SELECT id FROM users WHERE id=? AND campus=? AND role='student'",student,user.campus))
    ensure(await eligibleAthlete(student),409,'Se requiere un atleta o participante autorizado.')
    const amount=Number(b.amount)
    ensure(String(b.amount??'').trim() && Number.isFinite(amount)&&amount>0&&amount<100000000,400,'Marca no válida.')
    await run('INSERT INTO sport_results(student,teacher,discipline,metric,amount,unit) VALUES(?,?,?,?,?,?)',
      student,user.id,str(b.discipline,'Disciplina',2,100),str(b.metric,'Prueba',2,100),amount,str(b.unit,'Unidad',1,30))
    return 'Marca deportiva guardada.'
  },
  async useVoucher(user,b) {
    ensure(await manager(user),403,'Se requiere coordinación.')
    return transaction(async()=>{
      const code=str(b.code,'Código',5,180)
      found(await one('SELECT r.code FROM redemptions r JOIN users u ON u.id=r.student WHERE r.code=? AND u.campus=?',code,user.campus),'Código desconocido en tu sede.')
      ensure(!await one(`SELECT 1 FROM benefit_limits l JOIN redemptions r ON r.benefit=l.benefit WHERE r.code=? AND l.expires<DATE(UTC_TIMESTAMP()-INTERVAL 5 HOUR)`,code),409,'El convenio venció.')
      ensure(!await one('SELECT code FROM used_vouchers WHERE code=?',code),409,'Este código ya fue utilizado.')
      await run('INSERT INTO used_vouchers(code,manager) VALUES(?,?)',code,user.id)
      return 'Canje validado y marcado como utilizado.'
    })
  }
}
export async function eligibleAthlete(uid) {
  return Boolean(await one(`SELECT 1 FROM athletes WHERE student=? UNION ALL SELECT 1 FROM workshop_members m JOIN workshops w ON w.id=m.workshop
    JOIN users u ON u.id=m.student WHERE m.student=? AND m.state='Aprobada' AND w.gym_access=1 AND w.state='Activo' AND w.campus=u.campus LIMIT 1`,uid,uid))
}
export async function operations(user) {
  const manages=await manager(user)
  const scope=manages?'u.campus=?':'u.id=?'
  const key=manages?user.campus:user.id
  const applications=await all(`SELECT a.id,a.body,n.title,u.name,d.outcome,d.feedback FROM applications a JOIN users u ON u.id=a.applicant
    JOIN articles n ON n.id=a.article LEFT JOIN application_decisions d ON d.application_id=a.id WHERE ${scope} ORDER BY a.id DESC`,key)
  const results=await all(`SELECT r.*,u.name FROM sport_results r JOIN users u ON u.id=r.student WHERE ${scope} ORDER BY r.id DESC`,key)
  const students=manages?await all("SELECT id,name FROM users WHERE role='student' AND campus=? ORDER BY name",user.campus):[]
  const bills=await all(`SELECT t.id tutorial,t.title,t.minutes,u.id student,u.name,p.reference_code,p.cents FROM tutorials t
    JOIN tutorial_enrollments e ON e.tutorial=t.id JOIN users u ON e.student=u.id LEFT JOIN tutorial_payments p ON p.tutorial=t.id AND p.student=u.id
    WHERE t.status='Realizada' AND (${manages?'t.campus=? OR t.teacher=?':'t.teacher=? OR e.student=?'}) ORDER BY t.id DESC,u.name`,manages?user.campus:user.id,user.id)
  const bookings=manages?await all(`SELECT s.id slot,b.student,u.name,s.focus,s.starts,a.created FROM gym_bookings b JOIN gym_slots s ON s.id=b.slot
    JOIN users u ON u.id=b.student LEFT JOIN gym_attendance a ON a.slot=b.slot AND a.student=b.student WHERE s.campus=? ORDER BY s.starts DESC`,user.campus):[]
  return {manages,applications,results,students,bills,bookings}
}
