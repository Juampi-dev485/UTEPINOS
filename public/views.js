const paths = {
  home: 'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2',
  chat: 'M21 11.5a8 8 0 0 1-8 8H5l-3 2 1-5a8 8 0 0 1 7-13h3a8 8 0 0 1 8 8zM7 11h10m-10 4h6',
  book: 'M12 6c-3-2-6-3-10-2v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2zm0 0v15',
  medal: 'M12 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM7 16l-2 6 4-2 3 2 3-2 4 2-2-6M9 10l2 2 4-4',
  gift: 'M3 9h18v4H3zm2 4h14v8H5zm7-4v12m0-12H8a3 3 0 1 1 3-3l1 3zm0 0h4a3 3 0 1 0-3-3l-1 3z',
  news: 'M4 4h16v16H4zM8 8h8m-8 4h8m-8 4h5',
  brief: 'M3 7h18v13H3zm5 0V4h8v3M3 12l9 3 9-3m-9 1v4',
  run: 'M16 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm-1 3 3 4h4M6 10l5-3 4 2-4 6 4 2v5M2 18h5l4-3',
  user: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 10v-2c0-3 3-5 8-5s8 2 8 5v2',
  campus: 'M3 10l9-6 9 6zm2 0v8m5-8v8m4-8v8m5-8v8M3 20h18',
  check: 'M4 13l5 5L20 6',
  ai: 'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  exit: 'M11 4H4v16h7m2-13 5 5-5 5m-5-5h12',
  menu: 'M4 6h16M4 12h16M4 18h16',
  lock: 'M5 10h14v11H5zm3 0V6a4 4 0 1 1 8 0v4m-4 5v2'
}
export const icon = name => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (paths[name] || paths.arrow) + '"/></svg>'
export const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]))
export const route = (page, params = {}) => '#' + page + (Object.keys(params).length ? '?' + new URLSearchParams(params) : '')
const money = cents => 'S/ ' + (cents / 100).toFixed(2)
const localDate = value => {
  const date = new Date(value.includes('T') ? value : value.replace(' ', 'T') + 'Z')
  return new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima' }).format(date)
}
const number = value => new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 }).format(value)
const pill = (label, tone = '') => '<span class="pill ' + tone + '">' + e(label) + '</span>'
const empty = message => '<p class="empty">' + e(message) + '</p>'
const text = value => '<p class="prose">' + e(value) + '</p>'
const heading = (title, description) => '<header class="page-heading"><h1>' + e(title) + '</h1><p>' + e(description) + '</p></header>'
const section = (title, inner) => '<section class="section"><h2>' + e(title) + '</h2>' + inner + '</section>'
const panel = (body, style = '') => '<article class="panel ' + style + '">' + body + '</article>'
const grid = (items, message, style = '') => items.length ? '<div class="grid ' + style + '">' + items.join('') + '</div>' : empty(message)
const link = (label, href, style = 'ghost') => '<a class="button ' + style + '" href="' + e(href) + '">' + e(label) + '</a>'
const external = (label, href) => '<a class="button ghost" href="' + e(href) + '" target="_blank" rel="noopener noreferrer">' + e(label) + '</a>'
const button = (label, action, data = {}, style = 'ghost') => '<button type="button" class="button ' + style + '" data-action="' + action + '" data-payload="' + e(JSON.stringify(data)) + '">' + e(label) + '</button>'
const submit = (label, style = 'primary') => '<button class="button ' + style + '" type="submit">' + e(label) + '</button>'
const input = (name, label, attributes = '') => '<label>' + e(label) + '<input name="' + name + '" ' + attributes + '></label>'
const area = (name, label, attributes = '', value = '') => '<label>' + e(label) + '<textarea name="' + name + '" ' + attributes + '>' + e(value) + '</textarea></label>'
const select = (name, label, items, selected = '', placeholder = '') => '<label>' + e(label) + '<select name="' + name + '">' +
  (placeholder ? '<option value="">' + e(placeholder) + '</option>' : '') +
  items.map(item => {
    const [key, value] = Array.isArray(item) ? item : [item, item]
    return '<option value="' + e(key) + '"' + (String(key) === String(selected) ? ' selected' : '') + '>' + e(value) + '</option>'
  }).join('') + '</select></label>'
const hidden = (name, value) => '<input type="hidden" name="' + name + '" value="' + e(value) + '">'
const form = (action, fields, label, extra = '') => '<form class="form ' + extra + '" data-form="' + action + '">' + fields + submit(label) + '</form>'
const details = (title, body) => '<details class="disclosure"><summary>' + e(title) + '</summary>' + body + '</details>'
const actions = (...content) => '<div class="actions">' + content.join('') + '</div>'
const termInput = term => input('term', 'Periodo', 'required placeholder="2026-1" pattern="20[0-9]{2}-[12]" value="' + e(term) + '"')
const note = value => '<p class="note">' + e(value) + '</p>'
const cycles = Array.from({ length: 10 }, (_, index) => [index + 1, 'Ciclo ' + (index + 1)])
const campuses = session => session.campuses.map(c => [c.id, c.name])
const careers = session => session.careers.map(c => [c.id, c.name])
const articleKinds = ['Noticia', 'Evento', 'Oportunidad', 'Promoción', 'Empleo']
const modes = ['Virtual', 'Presencial']
const learner = session => session.user.role === 'student'
const filterBar = (s, p, fields = ['campus', 'career', 'cycle']) => form('filter',
  fields.map(field => ({
    campus: () => select('campus', 'Sede', campuses(s), p.get('campus'), 'Todas las sedes'),
    career: () => select('career', 'Carrera', careers(s), p.get('career'), 'Todas las carreras'),
    cycle: () => select('cycle', 'Ciclo', cycles, p.get('cycle'), 'Todos los ciclos'),
    kind: () => select('kind', 'Categoría', articleKinds, p.get('kind'), 'Todas las categorías'),
    q: () => input('q', 'Buscar', 'type="search" maxlength="100" placeholder="Título o tema" value="' + e(p.get('q')) + '"')
  })[field]()).join(''), 'Filtrar', 'filter')

export const modules = {
  operations: ['Postulaciones y seguimiento', 'Convocatorias, marcas deportivas y coordinación de sede.', 'brief', 'teal'],
  tutorials: ['Tutorías', 'Refuerzo académico entre sedes.', 'calendar', 'violet'],
  channels: ['Comunidad', 'Canales grupales y mensajería privada.', 'chat', 'rose'],
  library: ['Biblioteca digital', 'PDF, tesis modelo y proyectos guía.', 'book', 'teal'],
  rewards: ['Tokens y reconocimientos', 'Saldo, notas y tercio superior.', 'medal', 'amber'],
  benefits: ['UTP Beneficios', 'Convenios, descuentos y canjes.', 'gift', 'rose'],
  news: ['Noticias y oportunidades', 'Eventos, promociones y convocatorias.', 'news', 'violet'],
  projects: ['Proyectos y emprendimientos', 'Iniciativas de la comunidad universitaria.', 'brief', 'teal'],
  sports: ['Deporte y gimnasio', 'Talleres deportivos y reserva de turnos.', 'run', 'amber'],
  profile: ['Perfil profesional', 'Experiencias, habilidades y logros.', 'user', 'violet'],
  directory: ['Directorio intersedes', 'Busca personas por sede, carrera y ciclo.', 'campus', 'teal'],
  grades: ['Calificaciones y tercio', 'Registro de notas y cierre de grupos.', 'medal', 'amber'],
  review: ['Revisión académica', 'Coincidencias textuales y asistencia con IA.', 'ai', 'violet']
}

export function menu(s) {
  return [
    ['Académico', learner(s) ? ['tutorials', 'library', 'rewards'] : ['tutorials', 'library', 'review', 'grades']],
    ['Comunidad', ['channels', 'directory', 'news', 'projects', 'operations']],
    ['Vida universitaria', learner(s) ? ['sports', 'benefits', 'profile'] : ['sports']]
  ]
}

export function loginView(demoMode) {
  return '<main id="contenido" class="login-layout" tabindex="-1"><section class="login-photo">' +
    '<div class="photo-copy"><a class="brand on-dark" href="/"><img src="/mark.svg" width="40" height="40" alt=""><span>Ecosistema <strong>UTP</strong></span></a>' +
    '<div><p class="eyebrow">PORTAL UNIVERSITARIO</p><h1>Tu campus, conectado.</h1><p>Estudia, comparte proyectos y encuentra oportunidades en comunidad.</p></div></div></section>' +
    '<section class="login-panel"><div class="login-inner"><div class="mobile-brand"><img src="/mark.svg" alt="" width="38" height="38"> UTEPINOS</div>' +
    '<p class="eyebrow">ACCESO ACADÉMICO</p><h2>Inicia sesión</h2><p class="muted">Ingresa con tu cuenta para abrir tus aplicativos.</p>' +
    '<form id="login-form" class="form login-form">' +
    input('email', 'Correo universitario', 'type="email" required maxlength="160" autocomplete="username" placeholder="usuario@demo.utp.test"') +
    input('password', 'Contraseña', 'type="password" required maxlength="160" autocomplete="current-password" placeholder="Ingresa tu contraseña"') +
    '<p id="login-error" class="form-error" role="alert" hidden></p>' + submit('Ingresar') + '</form>' +
    (demoMode ? '<aside class="demo-box"><h3>Cuentas de demostración</h3><p>Selecciona un perfil para completar los datos.</p>' +
      '<div class="demo-actions"><button type="button" class="button ghost" data-demo="alumna">Estudiante</button>' +
      '<button type="button" class="button ghost" data-demo="docente">Docente</button><button type="button" class="button ghost" data-demo="editor">Estudiante editora</button></div></aside>' : '') +
    '<p class="login-foot">Portal académico universitario</p></div></section></main>'
}

function previousLayout(s, page, content) {
  const me = s.user
  const isStudent = learner(s)
  const campus = s.campuses.find(c => c.id === me.campus)?.name
  const career = s.careers.find(c => c.id === me.career)?.name
  const nav = (key, title, symbol) => '<a href="' + route(key) + '" class="nav-item"' + (key === page ? ' aria-current="page"' : '') + '>' + icon(symbol) + '<span>' + e(title) + '</span></a>'
  return '<div class="shell"><aside class="sidebar" id="sidebar" aria-label="Navegación principal">' +
    '<a class="brand on-dark" href="#home"><img src="/mark.svg" width="36" height="36" alt=""><span>Ecosistema <strong>UTP</strong></span></a>' +
    '<nav>' + nav('home', 'Inicio', 'home') + menu(s).map(([label, items]) => '<div class="nav-group"><p>' + e(label) + '</p>' +
      items.map(key => nav(key, modules[key][0], modules[key][2])).join('') + '</div>').join('') + '</nav>' +
    '<div class="sidebar-footer">' + button('Cerrar sesión', 'logout', {}, 'sidebar-logout') + '</div></aside>' +
    '<div class="shell-main"><header class="topbar"><div class="topbar-location"><button id="toggle-menu" type="button" class="icon-button" aria-label="Mostrar menú" aria-controls="sidebar" aria-expanded="false">' + icon('menu') + '</button>' +
    '<span>' + icon('campus') + e(campus) + '</span></div><div class="account">' +
    (isStudent ? '<a class="wallet" href="#rewards">' + icon('medal') + e(s.balance) + ' tokens</a>' : '') +
    '<span class="avatar" aria-hidden="true">' + e(me.name.split(' ').map(word => word[0]).slice(0, 2).join('')) + '</span>' +
    '<span class="account-label"><strong>' + e(me.name) + '</strong><small>' + e(isStudent ? (me.editor ? 'Estudiante · Edición' : 'Estudiante') : 'Docente') + '</small></span></div></header>' +
    '<main id="contenido" class="content" tabindex="-1" aria-label="' + e(page === 'home' ? 'Inicio' : modules[page]?.[0]) + '">' + content + '</main>' +
    '<footer class="shell-footer"><span>Proyecto académico · UTP</span><span>' + e(career) + (me.cycle ? ' · Ciclo ' + e(me.cycle) : '') + '</span></footer></div></div>'
}

export function home(s, d) {
  const isStudent = learner(s)
  const campus = s.campuses.find(c => c.id === s.user.campus)?.name
  const firstName = s.user.name.split(' ')[0]
  const featured = isStudent ? ['tutorials', 'library', 'channels', 'rewards', 'profile', 'sports'] : ['tutorials', 'review', 'grades', 'library', 'channels', 'sports']
  const stats = isStudent ? [
    [d.stats.tutorials, 'Tutorías inscritas', 'calendar', 'violet', 'tutorials'],
    [d.stats.tokens, 'Tokens disponibles', 'medal', 'amber', 'rewards'],
    [d.stats.recognition ? 'Reconocido' : 'Por evaluar', 'Tercio superior', 'check', 'teal', 'rewards']
  ] : [
    [d.stats.tutorials, 'Tutorías abiertas', 'calendar', 'violet', 'tutorials'],
    [d.stats.requests, 'Solicitudes por atender', 'chat', 'rose', 'tutorials'],
    [d.stats.reviews, 'Revisiones guardadas', 'ai', 'teal', 'review']
  ]
  return '<section class="hero"><div class="hero-inner"><p class="eyebrow">PORTAL ' + (isStudent ? 'ESTUDIANTIL' : 'DOCENTE') + ' · ' + e(campus.toLocaleUpperCase('es-PE')) + '</p>' +
    '<h1>Hola, ' + e(firstName) + '.</h1><p>' + (isStudent ? 'Accede a tus tutorías, recursos y oportunidades desde un solo lugar.' : 'Organiza tus tutorías, revisa trabajos y registra calificaciones.') + '</p>' +
    link(isStudent ? 'Explorar tutorías' : 'Ver solicitudes de tutoría', route('tutorials'), 'hero-button') + '</div><div class="hero-image" aria-hidden="true"></div></section>' +
    '<div class="stat-grid">' + stats.map(([value, label, symbol, tone, target]) => '<a class="stat" href="' + route(target) + '"><span class="tile ' + tone + '">' + icon(symbol) + '</span><span><strong>' + e(value) + '</strong><small>' + e(label) + '</small></span></a>').join('') + '</div>' +
    section('Tus aplicativos', '<div class="module-grid">' + featured.map(key => {
      const [name, description, symbol, tone] = modules[key]
      return '<a class="module-card" href="' + route(key) + '"><span class="tile ' + tone + '">' + icon(symbol) + '</span><span class="module-arrow">' + icon('arrow') + '</span>' +
        '<strong>' + e(name) + '</strong><span>' + e(description) + '</span></a>'
    }).join('') + '</div>') +
    section('Novedades', '<div class="news-mini">' + d.news.map(item => '<a href="' + route('news', { open: item.id }) + '">' + pill(item.kind, 'violet') + '<strong>' + e(item.title) + '</strong>' + icon('arrow') + '</a>').join('') + '</div>')
}

function directory(s, d, p) {
  return heading('Directorio intersedes', 'Encuentra estudiantes y docentes de distintas sedes, carreras y ciclos.') + filterBar(s, p) +
    grid(d.map(item => panel('<h3>' + e(item.name) + '</h3>' + pill(item.role === 'student' ? 'Estudiante' : 'Docente', 'violet') +
      note(item.campus_name + ' · ' + item.career_name + (item.cycle ? ' · Ciclo ' + item.cycle : '')) +
      actions(item.id !== s.user.id ? link('Enviar mensaje', route('channels', { contact: item.id })) : '',
        item.role === 'student' ? link('Ver perfil', route('profile', { student: item.id })) : ''))), 'No hay personas que coincidan con los filtros.')
}

function tutorials(s, d, p) {
  const isStudent = learner(s)
  const available = d.requests.filter(item => !item.tutorial_id)
  const requested = available.find(item => String(item.id) === p.get('request'))
  const defaultCampus = requested?.campus || s.user.campus
  const signup = form('tutorialRequest', input('topic', 'Tema', 'required minlength="3" maxlength="120"') +
    select('mode', 'Modalidad', modes) + input('preferred', 'Horario disponible (opcional, hora de Perú)', 'type="datetime-local"') + area('details', '¿Qué necesitas reforzar?', 'required minlength="5" maxlength="1200"'), 'Enviar solicitud')
  const setup = form('tutorialCreate',
    (requested ? hidden('request', requested.id) + note('Solicitud de ' + requested.student_name + ' · ' + requested.campus_name) : '') +
    input('title', 'Título', 'required minlength="3" maxlength="120" value="' + e(requested?.topic) + '"') +
    select('campus', 'Sede', campuses(s), defaultCampus) + select('cycle', 'Ciclo', cycles, requested?.cycle || 6) + select('mode', 'Modalidad', modes, requested?.mode) +
    input('starts', 'Inicio (hora de Perú)', 'type="datetime-local" required value="' + e(requested?.preferred?.slice(0, 16)) + '"') + select('minutes', 'Duración', [[60, '1 hora'], [120, '2 horas'], [180, '3 horas']]) +
    input('capacity', 'Aforo', 'type="number" min="8" max="50" value="12" required') +
    input('place', 'Enlace HTTPS o aula', 'required maxlength="600"') + (requested ? link('Crear sin solicitud', route('tutorials')) : ''), 'Publicar tutoría')
  const cards = d.list.map(item => {
    const active = ['Abierta', 'Confirmada'].includes(item.status)
    const future = new Date(item.starts) > new Date()
    const ended = +new Date(item.starts) + item.minutes * 60000 <= Date.now()
    const cost = d.rate * item.minutes / 60
    return panel('<div class="meta">' + pill(item.mode, 'violet') + pill(item.status, item.status === 'Confirmada' ? 'teal' : '') + '</div>' +
      '<h3>' + e(item.title) + '</h3>' + note(item.teacher_name + ' · ' + item.campus_name + ' · Ciclo ' + item.cycle) +
      note(localDate(item.starts) + ' · ' + item.minutes / 60 + ' h · ' + money(cost) + ' por estudiante') +
      '<p><strong>' + item.enrolled + ' / ' + item.capacity + '</strong> inscritos · Mínimo 8</p>' +
      (!isStudent && item.teacher === s.user.id ? note('Ingreso ' + (item.status === 'Realizada' ? 'registrado (demo)' : 'estimado') + ' · ' + money(item.status === 'Cancelada' ? 0 : item.enrolled * cost)) : '') +
      actions(item.place ? (item.mode === 'Virtual' ? external('Abrir sala virtual', item.place) : note(item.place)) : '',
        isStudent && active && future && (item.joined || item.enrolled < item.capacity) ? button(item.joined ? 'Retirar inscripción' : 'Inscribirme', 'tutorialJoin', { id: item.id, action: item.joined ? 'leave' : 'join' }, item.joined ? 'ghost' : 'primary') : '',
        !isStudent && item.teacher === s.user.id && active ? button('Cancelar sesión', 'tutorialState', { id: item.id, status: 'Cancelada' }) : '',
        !isStudent && item.teacher === s.user.id && item.status === 'Confirmada' && ended ? button('Marcar realizada', 'tutorialState', { id: item.id, status: 'Realizada' }, 'primary') : ''))
  })
  return heading('Tutorías académicas', 'Sesiones virtuales y presenciales con un mínimo de 8 participantes. Tarifa de S/ 2.50 por estudiante y hora.') +
    (requested ? panel('<h2>Atender solicitud</h2>' + setup) : details(isStudent ? 'Solicitar una tutoría' : 'Programar tutoría', isStudent ? signup : setup)) +
    section('Sesiones', filterBar(s, p) + grid(cards, 'No hay tutorías para estos filtros.')) +
    section(isStudent ? 'Mis solicitudes' : 'Solicitudes de la carrera', grid(d.requests.map(item => panel(
      pill(item.tutorial_id ? 'Programada' : 'Pendiente', item.tutorial_id ? 'teal' : 'amber') + '<h3>' + e(item.topic) + '</h3>' +
      note(item.student_name + ' · ' + item.campus_name + ' · ' + item.mode) + text(item.details) + (item.preferred ? note('Disponibilidad · ' + localDate(item.preferred)) : '') +
      (!isStudent && !item.tutorial_id ? link('Atender solicitud', route('tutorials', { request: item.id }), 'primary') : ''))), 'Aún no hay solicitudes.'))
}

function channels(s, d) {
  const target = d.contact ? hidden('contact', d.contact.id) : hidden('channel', d.channel.id)
  const current = d.contact ? d.contact.name : d.channel.name
  return heading('Comunidad académica', 'Conversa entre sedes o envía un mensaje privado para pedir orientación.') +
    '<div class="chat-layout"><aside class="panel chat-nav"><h2>Canales</h2>' +
    d.channels.map(item => '<a href="' + route('channels', { channel: item.id }) + '"' + (d.channel?.id === item.id ? ' aria-current="page"' : '') + '># ' + e(item.name) + '</a>').join('') +
    '<h2>Mensajes privados</h2>' + d.contacts.map(item => '<a href="' + route('channels', { contact: item.id }) + '"' + (d.contact?.id === item.id ? ' aria-current="page"' : '') + '>' +
      e(item.name) + ' <small>' + e(item.campus_name) + '</small></a>').join('') + '</aside>' +
    '<section class="panel chat-room"><div class="chat-heading"><div><h2>' + e(current) + '</h2>' +
    note(d.contact ? 'Conversación privada' : d.channel.description) + '</div>' + button('Actualizar', 'reload') + '</div>' +
    '<div class="messages" role="log" aria-label="Mensajes recientes">' + (d.messages.length ? d.messages.map(message => '<article class="message' + (message.author === s.user.id ? ' own' : '') + '">' +
      '<header><strong>' + e(message.name) + '</strong><small>' + e(message.campus_name) + ' · ' + e(localDate(message.created)) + '</small></header>' + text(message.body) + '</article>').join('') : empty('Aún no hay mensajes.')) + '</div>' +
    form('message', target + area('body', 'Escribe tu mensaje', 'required maxlength="1500" rows="2"'), 'Enviar mensaje', 'chat-form') + '</section></div>'
}

function library(s, d, p) {
  return heading('Biblioteca digital', 'Explora documentos PDF por carrera. Desbloquea con tokens los recursos con acceso restringido.') +
    (!learner(s) ? details('Incorporar fuente académica', form('source', input('title', 'Título', 'required') +
      select('kind', 'Tipo', ['Artículo científico', 'Tesis UTP', 'Proyecto de investigación']) + area('citation', 'Autor, año y publicación', 'required') +
      input('url', 'Enlace del repositorio o editor', 'type="url" required'), 'Guardar fuente')) : '') + filterBar(s, p, ['career', 'q']) + grid(d.map(item => panel('<div class="meta">' + pill(item.kind, 'teal') + pill(item.cost ? item.cost + ' tokens' : 'Libre') + '</div>' +
        '<h3>' + e(item.title) + '</h3>' + note(item.career_name) + text(item.description) +
        (item.url ? external('Consultar fuente original', item.url) : item.unlocked ? external('Abrir PDF', '/api/pdf/' + item.id) : button('Desbloquear · ' + item.cost + ' tokens', 'unlock', { id: item.id }, 'primary')))),
        'No se encontraron documentos.')
}

function rewards(s, d) {
  return heading('Tokens y reconocimientos', 'Gana 5 tokens por cada parcial o final con una calificación superior a 17.') +
    panel('<div class="balance"><span class="tile amber">' + icon('medal') + '</span><div><h2>' + e(d.balance) + ' tokens</h2>' + note('Saldo disponible') + '</div></div>' +
      actions(link('Explorar biblioteca', '#library'), link('Ver beneficios', '#benefits'))) +
    section('Tercio superior', grid(d.recognition.map(item => panel(pill(item.tokens ? 'Reconocido' : 'Evaluado', item.tokens ? 'teal' : '') +
      '<h3>Periodo ' + e(item.term) + '</h3>' + note('Promedio ponderado · ' + number(item.average)) + (item.tokens ? note('Recompensa · ' + item.tokens + ' tokens') : ''))),
      'Tu grupo aún no tiene un periodo cerrado con notas finales.')) +
    section('Rendimiento por periodo cerrado', rows(['Periodo', 'Promedio ponderado', 'Finales'], d.history.map(x => [x.term, number(x.average), x.courses]), 'Pendiente del primer cierre.')) +
    section('Movimientos', rows(['Concepto', 'Fecha', 'Tokens'], d.ledger.map(item => [item.reason, localDate(item.created), (item.delta > 0 ? '+' : '') + item.delta]), 'Aún no hay movimientos.')) +
    section('Mis calificaciones', rows(['Curso', 'Periodo', 'Evaluación', 'Nota', 'Créditos'], d.grades.map(item => [item.course, item.term, item.kind, number(item.score), item.credits]), 'Aún no hay notas.'))
}

function benefits(s, d) {
  return heading('UTP Beneficios', 'Consulta convenios de demostración y canjea beneficios con tus tokens.') +
    grid(d.map(item => panel('<div class="meta">' + pill(item.cost ? item.cost + ' tokens' : 'Sin costo', 'rose') +
      (item.top_only ? pill('Tercio superior', 'amber') : '') + '</div><h3>' + e(item.title) + '</h3>' + note(item.partner) + text(item.description) + (item.expires ? note('Vigente hasta ' + item.expires) : '') + (item.quota ? note('Cupos disponibles · ' + (item.quota - item.claimed)) : '') +
      (item.used_at ? pill('Utilizado · ' + localDate(item.used_at), 'teal') : item.code ? '<p>Código <strong>' + e(item.code) + '</strong></p>' : item.top_only && !item.recognized ? note('Disponible con reconocimiento de tercio superior.') :
        button('Canjear beneficio', 'redeem', { id: item.id }, 'primary')))), 'Todavía no hay convenios.')
}

function news(s, d, p) {
  const opened = d.posts.find(item => String(item.id) === p.get('open'))
  const card = item => panel('<div class="meta">' + pill(item.kind, 'violet') + '</div><h3>' + e(item.title) + '</h3>' +
    note(item.author_name + ' · ' + item.campus_name) +
    note(item.views + ' lecturas · ' + (item.votes ? item.rating + '/5 (' + item.votes + ' valoraciones)' : 'Aún sin valoraciones')) +
    link('Leer publicación', route('news', { open: item.id, ...(p.get('kind') ? { kind: p.get('kind') } : {}) })))
  const full = opened ? panel('<div class="meta">' + pill(opened.kind, 'violet') + '</div><h2>' + e(opened.title) + '</h2>' +
    note(opened.author_name + ' · ' + opened.campus_name) + text(opened.body) +
    (opened.project_id ? link('Ver iniciativa · ' + opened.project_title, route('projects', { id: opened.project_id })) : '') +
    note(opened.views + ' lecturas · ' + (opened.votes ? opened.rating + '/5 (' + opened.votes + ' valoraciones)' : 'Aún sin valoraciones')) +
    (opened.author !== s.user.id ? form('rate', hidden('id', opened.id) + select('score', 'Valorar publicación', [[5, '5 · Excelente'], [4, '4 · Muy buena'], [3, '3 · Buena'], [2, '2 · Regular'], [1, '1 · Puede mejorar']], opened.myScore || 5), 'Guardar valoración', 'inline') : '') +
    (opened.author !== s.user.id && ['Oportunidad', 'Empleo'].includes(opened.kind) ? opened.applied ? note('Postulación enviada.') :
      details('Postular', form('apply', hidden('id', opened.id) + area('body', 'Presentación', 'required minlength="15" maxlength="1500"'), 'Enviar postulación')) : '') +
    link('Volver a las publicaciones', route('news', p.get('kind') ? { kind: p.get('kind') } : {}))) : ''
  const publication = form('article', (d.project ? hidden('project', d.project.id) + note('Iniciativa vinculada · ' + d.project.title) : '') +
    input('title', 'Título', 'required minlength="4" maxlength="130" value="' + e(d.project?.title) + '"') +
    select('kind', 'Categoría', articleKinds) + select('scholarship', 'Incentivo deportivo', [['no', 'Sin incentivo'], ['yes', 'Beca deportiva · 8 tokens (categoría Oportunidad)']]) + area('body', 'Contenido', 'required minlength="15" maxlength="3500"'), 'Publicar')
  const editorial = s.user.editor ? d.project ? panel('<h2>Difundir iniciativa</h2>' + publication) : details('Crear publicación', publication) : ''
  return heading('Noticias y oportunidades', 'Canal dirigido por estudiantes de Comunicación. Encuentra eventos, promociones, becas y convocatorias.') +
    section('Equipo editorial y rating', note(d.channelRating.votes ? 'Canal · ' + d.channelRating.score + '/5 sobre ' + d.channelRating.votes + ' valoraciones.' : 'Canal pendiente de su primera valoración.') +
      rows(['Editor/a', 'Publicaciones', 'Votos', 'Rating sobre 5'], d.team.map(x => [x.name, x.stories, x.votes, x.score ?? '—']), 'Sin equipo asignado.')) +
    editorial + filterBar(s, p, ['kind']) + full + (opened ? '' : grid(d.posts.map(card), 'Aún no hay publicaciones en esta categoría.')) +
    (s.user.editor ? section('Postulaciones recibidas', grid(d.applications.map(item => panel('<h3>' + e(item.title) + '</h3>' +
      note(item.name + ' · ' + item.campus_name) + text(item.body) + link('Escribir a la persona', route('channels', { contact: item.applicant })))), 'Aún no hay postulaciones.')) : '')
}

function projects(s, d, p) {
  const add = details('Publicar una iniciativa', form('project', input('title', 'Título', 'required minlength="3" maxlength="120"') +
    select('kind', 'Tipo', ['Proyecto', 'Emprendimiento']) + area('body', 'Descripción', 'required minlength="10" maxlength="2000"') +
    input('url', 'Enlace HTTPS (opcional)', 'type="url" maxlength="600"'), 'Publicar iniciativa'))
  return heading('Proyectos y emprendimientos', 'Comparte iniciativas relacionadas con tu carrera y encuentra estudiantes con quienes colaborar.') +
    (p.get('id') ? actions(link('Ver todas las iniciativas', route('projects'))) : (learner(s) ? add : '') + filterBar(s, p)) +
    grid(d.map(item => panel(pill(item.kind, 'teal') + '<h3>' + e(item.title) + '</h3>' +
      note(item.author + ' · ' + item.campus_name + ' · ' + item.career_name) + text(item.body) +
      actions(link('Ver perfil', route('profile', { student: item.student })), item.url ? external('Abrir proyecto', item.url) : '',
        s.user.editor ? link('Difundir en noticias', route('news', { project: item.id })) : ''))), 'No se encontraron iniciativas.')
}

function profile(s, d) {
  const me = d.learner
  return heading(d.own ? 'Mi perfil profesional' : me.name, me.career_name + ' · ' + me.campus_name + ' · Ciclo ' + me.cycle) +
    panel('<h2>Presentación</h2>' + (me.bio ? text(me.bio) : note('Aún no hay presentación.')) + (d.recognition ? pill('Tercio superior', 'amber') : '') +
      (d.own ? details('Editar presentación', form('bio', area('bio', 'Sobre mí', 'maxlength="800"', me.bio), 'Guardar presentación')) : '')) +
    section('Trayectoria', (d.own ? details('Añadir experiencia', form('portfolio', select('kind', 'Tipo', d.kinds) +
      input('title', 'Título', 'required minlength="3" maxlength="120"') + area('body', 'Descripción', 'required minlength="5" maxlength="1500"'), 'Añadir experiencia')) : '') +
      grid(d.items.map(item => panel(pill(item.kind, 'violet') + '<h3>' + e(item.title) + '</h3>' + text(item.body) +
        (d.own ? button('Retirar experiencia', 'removePortfolio', { id: item.id }) : ''))), 'Aún no hay experiencias registradas.'))
}

function sports(s, d, p) {
  const isStudent = learner(s)
  const inCampus = s.user.campus === d.campus
  const classes = d.workshops.map(item => panel('<div class="meta">' + pill(item.state, item.state === 'Activo' ? 'teal' : 'amber') +
    (item.gym_access ? pill('Taller autorizado') : '') + '</div><h3>' + e(item.title) + '</h3>' +
    note(item.campus_name + ' · ' + item.enrolled + '/' + item.capacity + ' plazas aprobadas') +
    (isStudent && inCampus && item.state === 'Activo' ? (item.my_state ? pill(item.my_state, item.my_state === 'Aprobada' ? 'teal' : 'amber') :
      button('Solicitar inscripción', 'workshopJoin', { id: item.id }, 'primary')) : '')))
  const slots = d.slots.map(item => panel('<h3>' + e(item.focus) + '</h3>' + note(localDate(item.starts)) +
    note(item.reserved + '/' + item.capacity + ' plazas reservadas') +
    (d.eligible && new Date(item.starts) > new Date() && (item.booked || item.reserved < item.capacity) ? button(item.booked ? 'Cancelar reserva' : 'Reservar turno', 'gym',
      { id: item.id, action: item.booked ? 'leave' : 'join' }, item.booked ? 'ghost' : 'primary') : '')))
  return heading('Deporte y gimnasio', 'Talleres, preparación física y turnos para deportistas de la universidad.') +
    form('filter', select('campus', 'Sede', campuses(s), d.campus), 'Ver sede', 'filter') +
    section('Talleres deportivos', grid(classes, 'Esta sede aún no tiene talleres de demostración.')) +
    section('Gimnasio para deportistas', note(isStudent ? (d.eligible ? 'Tienes acceso a los turnos de tu sede.' : 'Las reservas requieren acreditación deportiva o un taller autorizado y aprobado en tu sede.') :
      'Los turnos están reservados para atletas y estudiantes aprobados en talleres autorizados.') + grid(slots, 'Esta sede aún no tiene turnos.') +
      link('Ver becas y oportunidades', '#news?kind=Oportunidad')) +
    (!isStudent && inCampus ? section('Gestión deportiva de la sede',
      grid(d.pending.map(item => panel('<h3>' + e(item.name) + '</h3>' + note(item.title) +
        button('Aprobar inscripción', 'workshopApprove', { workshop: item.workshop, student: item.id }, 'primary'))), 'No hay solicitudes deportivas pendientes.') +
      (d.learners.some(x => !x.athlete) ? details('Acreditar atleta', form('athlete',
        select('student', 'Estudiante', d.learners.filter(x => !x.athlete).map(x => [x.id, x.name])), 'Registrar acreditación')) : '') +
      note('Atletas acreditados · ' + d.learners.filter(x => x.athlete).length)) : '')
}

function rows(headers, data, message) {
  return data.length ? '<div class="table-wrap"><table><thead><tr>' + headers.map(label => '<th scope="col">' + e(label) + '</th>').join('') +
    '</tr></thead><tbody>' + data.map(row => '<tr>' + row.map(cell => '<td>' + e(cell) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : empty(message)
}
function grades(s, d) {
  const inputGrade = d.enrollments.length ? details('Registrar calificación', form('grade',
    select('registration', 'Estudiante y curso matriculado', d.enrollments.map(x => [JSON.stringify([x.student, x.title]), x.name + ' · ' + x.title + ' (' + x.credits + ' créditos)'])) +
    hidden('term', d.term) + select('kind', 'Evaluación', ['Parcial', 'Final']) + input('score', 'Nota sobre 20', 'type="number" min="0" max="20" step="0.01" required'), 'Registrar nota')) : ''
  const manage = d.manages && !d.closure ? details('Cursos y matrícula del grupo',
    form('course', hidden('cycle', d.cycle) + input('title', 'Nombre del curso lectivo', 'required') + input('credits', 'Créditos', 'type="number" min="1" max="10" required'), 'Agregar curso') +
    (d.catalog.length && d.learners.length ? form('enrollCourse', hidden('term', d.term) + select('student', 'Estudiante', d.learners.map(x => [x.id, x.name])) +
      select('course_id', 'Curso', d.catalog.map(x => [x.id, x.title])), 'Matricular') : '') +
    rows(['Estudiante', 'Curso', 'Créditos'], d.enrollments.map(x => [x.name, x.title, x.credits]), 'Sin matrículas.')) : ''
  return heading('Calificaciones y tercio superior', 'Selecciona el periodo y ciclo. Los créditos provienen del catálogo de la carrera.') +
    form('filter', termInput(d.term) + select('cycle', 'Ciclo', cycles, d.cycle), 'Consultar grupo', 'filter') + manage + (d.closure ? '' : inputGrade) +
    section('Ranking de notas finales', note('El corte incluye a quienes empatan en el límite del tercio. El cierre acredita 10 tokens por estudiante reconocido.') +
      rows(['Posición', 'Estudiante', 'Promedio', 'Cursos'], d.ranking.map((item, index) => [index + 1, item.name, number(item.average), item.courses]), 'Todavía no hay calificaciones finales.') +
      (d.closure ? pill('Grupo cerrado', 'teal') : d.ranking.length ? button('Cerrar grupo y otorgar reconocimientos', 'closeCohort', { term: d.term, cycle: d.cycle }, 'primary') : '')) +
    section('Evaluaciones registradas', rows(['Estudiante', 'Curso', 'Evaluación', 'Nota', 'Créditos'], d.grades.map(item => [item.name, item.course, item.kind, number(item.score), item.credits]), 'Todavía no hay evaluaciones.'))
}

function review(s, d) {
  const field = input('title', 'Título de la revisión', 'required minlength="3" maxlength="140"') +
    area('text', 'Texto del trabajo', 'required minlength="25" maxlength="14000" rows="5"') +
    area('reference', 'Texto de referencia', 'maxlength="14000" rows="5"') +
    (d.ai ? '<label class="check-row"><input type="checkbox" name="ai" value="yes"> Enviar estos textos a OpenAI para obtener sugerencias</label>' :
      note('Comparación local disponible. La asistencia de IA se habilita en el servidor.'))
  return heading('Revisión académica', 'Identifica coincidencias textuales para que el docente revise citas, paráfrasis y referencias.') +
    panel(form('review', field, 'Analizar trabajo')) +
    section('Mis revisiones', grid(d.list.map(item => panel('<h3>' + e(item.title) + '</h3>' + note(localDate(item.created)) +
      (item.result.compared ? pill(item.result.percentage + ' % de coincidencia de frases', 'violet') : pill('Sin base textual suficiente', 'amber')) +
      (item.result.matches.length ? '<ul>' + item.result.matches.map(match => '<li>' + e(match) + '</li>').join('') + '</ul>' : '') +
      (item.result.ai ? details('Sugerencias de IA', text(item.result.ai)) : '') +
      (item.result.aiError ? note('La asistencia de IA no estuvo disponible para esta revisión.') : '') +
      details('Guardar dictamen docente', form('reviewNote', hidden('id', item.id) + area('feedback', 'Conclusión y acciones', 'required minlength="5" maxlength="1000"', item.feedback), 'Guardar dictamen')) +
      note('Resultado orientativo. La revisión de las citas y el contexto corresponde al docente.'))), 'Aún no hay revisiones.'))
}

function operations(s, d) {
  const status = item => pill(item.outcome || 'Pendiente', item.outcome === 'Seleccionada' ? 'teal' : '')
  const queues = grid(d.applications.map(item => panel(status(item) + '<h3>' + e(item.title) + '</h3>' + note(item.name) + text(item.body) +
    (item.feedback ? text(item.feedback) : d.manages ? form('decision', hidden('id', item.id) + select('outcome', 'Decisión', ['Seleccionada', 'Descartada']) +
      area('feedback', 'Fundamento', 'required minlength="5" maxlength="600"'), 'Resolver postulación') : ''))), 'Todavía no hay postulaciones.')
  const results = rows(['Fecha', 'Estudiante', 'Disciplina', 'Prueba', 'Marca', 'Unidad'], d.results.map(x => [localDate(x.created), x.name, x.discipline, x.metric, x.amount, x.unit]), 'Todavía no hay marcas registradas.')
  const admin = d.manages ? section('Coordinación de sede',
    details('Registrar marca deportiva', form('sportResult', select('student', 'Estudiante', d.students.map(x => [x.id, x.name])) +
      input('discipline', 'Disciplina', 'required') + input('metric', 'Prueba', 'required') + input('amount', 'Resultado', 'type="number" step="0.01" min="0.01" required') +
      input('unit', 'Unidad (kg, segundos, metros…)', 'required'), 'Guardar marca')) +
    details('Crear o actualizar taller', form('workshop', input('title', 'Disciplina', 'required') + select('state', 'Estado', ['Activo', 'Propuesto']) +
      input('capacity', 'Aforo', 'type="number" min="1" max="200" required') + select('gym', 'Acceso a gimnasio', [['yes', 'Autorizado'], ['no', 'Sin acceso']]), 'Guardar taller')) +
    details('Registrar ingreso al gimnasio', grid(d.bookings.map(b => panel(text(b.name + ' · ' + b.focus) + note(localDate(b.starts)) +
      (b.created ? pill('Ingreso registrado', 'teal') : button('Registrar ingreso', 'checkIn', { slot: b.slot, student: b.student })))), 'Aún no hay reservas.')) +
    details('Programar turno de gimnasio', form('gymSlot', input('focus', 'Sesión de preparación', 'required') +
      input('starts', 'Inicio en Perú', 'type="datetime-local" required') + input('capacity', 'Aforo', 'type="number" min="1" max="100" required'), 'Publicar turno')) +
    details('Publicar descuento o convenio', form('offer', input('title', 'Beneficio', 'required') + input('partner', 'Empresa o institución', 'required') +
      area('description', 'Condiciones de uso', 'required minlength="10"') + input('cost', 'Costo en tokens', 'type="number" min="0" value="0" required') +
      input('expires', 'Vigencia hasta (opcional)', 'type="date"') + input('quota', 'Cupos (opcional)', 'type="number" min="1" max="100000"') +
      select('exclusive', 'Elegibilidad', [['no', 'Todos los estudiantes'], ['yes', 'Tercio superior']]), 'Publicar beneficio')) +
    details('Validar código de canje', form('useVoucher', input('code', 'Código presentado', 'required'), 'Marcar como utilizado'))) : ''
  return heading('Postulaciones y seguimiento', d.manages ? 'Coordina oportunidades y deporte en tu sede.' : 'Consulta tus postulaciones y tu historial deportivo.') +
    section(d.manages ? 'Postulaciones de la sede' : 'Mis postulaciones', queues) + section('Historial de marcas deportivas', results) +
    section('Cobros de tutorías realizadas', grid(d.bills.map(b => panel(text(b.title + ' · ' + b.name) + note(money(b.minutes * 250 / 60)) +
      (b.reference_code ? note('Conciliado · ' + b.reference_code) : d.manages ? form('confirmPayment', hidden('tutorial', b.tutorial) + hidden('student', b.student) +
        input('reference', 'Comprobante del cobro externo', 'required minlength="4" maxlength="100"'), 'Confirmar cobro') : pill('Pendiente')))), 'Aún no hay tutorías realizadas.')) + admin
}

export const views = { home: portalHome, directory, tutorials, channels, library, rewards, benefits, news, projects, profile, sports, grades, review, operations }

const sourceIcons = { "Inicio": "<svg data-testid=\"cc-icon__svg\" class=\"cc-icon sc-cc-icon\" width=\"24\" height=\"24\" viewBox=\"0 0 1024 1024\"><path d=\"M921.6 349.867l-384-298.667c-17.067-12.8-38.4-12.8-51.2 0l-384 298.667c-12.8 8.533-17.067 21.333-17.067 34.133v469.333c0 72.533 55.467 128 128 128h597.333c72.533 0 128-55.467 128-128v-469.333c0-12.8-4.267-25.6-17.067-34.133zM597.333 896h-170.667v-341.333h170.667v341.333zM853.333 853.333c0 25.6-17.067 42.667-42.667 42.667h-128v-384c0-25.6-17.067-42.667-42.667-42.667h-256c-25.6 0-42.667 17.067-42.667 42.667v384h-128c-25.6 0-42.667-17.067-42.667-42.667v-448l341.333-264.533 341.333 264.533v448z\" class=\"sc-cc-icon\"></path></svg>", "Calendario": "<svg data-testid=\"cc-icon__svg\" class=\"cc-icon sc-cc-icon\" width=\"24\" height=\"24\" viewBox=\"0 0 1024 1024\"><path d=\"M810.667 128h-85.333v-42.667c0-25.6-17.067-42.667-42.667-42.667s-42.667 17.067-42.667 42.667v42.667h-256v-42.667c0-25.6-17.067-42.667-42.667-42.667s-42.667 17.067-42.667 42.667v42.667h-85.333c-72.533 0-128 55.467-128 128v597.333c0 72.533 55.467 128 128 128h597.333c72.533 0 128-55.467 128-128v-597.333c0-72.533-55.467-128-128-128zM213.333 213.333h85.333v42.667c0 25.6 17.067 42.667 42.667 42.667s42.667-17.067 42.667-42.667v-42.667h256v42.667c0 25.6 17.067 42.667 42.667 42.667s42.667-17.067 42.667-42.667v-42.667h85.333c25.6 0 42.667 17.067 42.667 42.667v128h-682.667v-128c0-25.6 17.067-42.667 42.667-42.667zM810.667 896h-597.333c-25.6 0-42.667-17.067-42.667-42.667v-384h682.667v384c0 25.6-17.067 42.667-42.667 42.667z\" class=\"sc-cc-icon\"></path></svg>", "Cursos": "<svg data-testid=\"cc-icon__svg\" class=\"cc-icon sc-cc-icon\" width=\"24\" height=\"24\" viewBox=\"0 0 1024 1024\"><path d=\"M853.333 42.667h-576c-81.067 0-149.333 68.267-149.333 149.333v640c0 81.067 68.267 149.333 149.333 149.333h576c25.6 0 42.667-17.067 42.667-42.667v-853.333c0-25.6-17.067-42.667-42.667-42.667zM277.333 128h533.333v554.667h-533.333c-21.333 0-42.667 4.267-64 17.067v-507.733c0-34.133 29.867-64 64-64zM277.333 896c-34.133 0-64-29.867-64-64s29.867-64 64-64h533.333v128h-533.333z\" class=\"sc-cc-icon\"></path></svg>", "Trámites": "<svg data-testid=\"cc-icon__svg\" class=\"cc-icon sc-cc-icon\" width=\"24\" height=\"24\" viewBox=\"0 0 1024 1024\"><path d=\"M891.733 366.933c-4.267-4.267-4.267-8.533-8.533-12.8l-298.667-298.667c-4.267-4.267-8.533-8.533-12.8-8.533-4.267-4.267-12.8-4.267-17.067-4.267h-298.667c-72.533 0-128 55.467-128 128v682.667c0 72.533 55.467 128 128 128h512c72.533 0 128-55.467 128-128v-469.333c0-4.267 0-12.8-4.267-17.067zM597.333 187.733l153.6 153.6h-153.6v-153.6zM768 896h-512c-25.6 0-42.667-17.067-42.667-42.667v-682.667c0-25.6 17.067-42.667 42.667-42.667h256v256c0 25.6 17.067 42.667 42.667 42.667h256v426.667c0 25.6-17.067 42.667-42.667 42.667z\" class=\"sc-cc-icon\"></path></svg>", "Eventos": "<svg data-testid=\"cc-icon__svg\" class=\"cc-icon sc-cc-icon\" width=\"24\" height=\"24\" viewBox=\"0 0 1024 1024\"><path d=\"M768 128h-42.667c0-46.933-38.4-85.333-85.333-85.333h-256c-46.933 0-85.333 38.4-85.333 85.333h-42.667c-72.533 0-128 55.467-128 128v597.333c0 72.533 55.467 128 128 128h512c72.533 0 128-55.467 128-128v-597.333c0-72.533-55.467-128-128-128zM384 128h256v85.333h-256v-42.667c0 0 0 0 0 0s0 0 0 0v-42.667zM810.667 853.333c0 25.6-17.067 42.667-42.667 42.667h-512c-25.6 0-42.667-17.067-42.667-42.667v-597.333c0-25.6 17.067-42.667 42.667-42.667h42.667c0 46.933 38.4 85.333 85.333 85.333h256c46.933 0 85.333-38.4 85.333-85.333h42.667c25.6 0 42.667 17.067 42.667 42.667v597.333z\" class=\"sc-cc-icon\"></path></svg>", "Refuerzo académico": "<svg data-testid=\"cc-icon__svg\" class=\"cc-icon sc-cc-icon\" width=\"24\" height=\"24\" viewBox=\"0 0 1024 1024\"><path d=\"M925.867 98.133c-64-64-166.4-64-230.4 0l-576 576c-4.267 4.267-8.533 12.8-12.8 17.067l-64 234.667c-4.267 12.8 0 29.867 12.8 42.667 8.533 8.533 17.067 12.8 29.867 12.8 4.267 0 8.533 0 12.8 0l234.667-64c8.533 0 12.8-4.267 17.067-12.8l576-576c64-64 64-166.4 0-230.4zM866.133 268.8l-567.467 567.467-153.6 42.667 42.667-153.6 567.467-567.467c29.867-29.867 81.067-29.867 110.933 0s29.867 81.067 0 110.933z\" class=\"sc-cc-icon\"></path></svg>", "Ver perfil": "<svg data-testid=\"cc-icon__svg\" class=\"cc-icon sc-cc-icon\" width=\"24\" height=\"24\" viewBox=\"0 0 1024 1024\"><path d=\"M512 512c119.467 0 213.333-93.867 213.333-213.333s-93.867-213.333-213.333-213.333-213.333 93.867-213.333 213.333 93.867 213.333 213.333 213.333zM512 170.667c72.533 0 128 55.467 128 128s-55.467 128-128 128-128-55.467-128-128 55.467-128 128-128zM896 810.667v85.333c0 25.6-17.067 42.667-42.667 42.667s-42.667-17.067-42.667-42.667v-85.333c0-72.533-55.467-128-128-128h-341.333c-72.533 0-128 55.467-128 128v85.333c0 25.6-17.067 42.667-42.667 42.667s-42.667-17.067-42.667-42.667v-85.333c0-119.467 93.867-213.333 213.333-213.333h341.333c119.467 0 213.333 93.867 213.333 213.333z\" class=\"sc-cc-icon\"></path></svg>" }
const pic = (id, cls = '', alt = '') => '<img class="' + cls + '" src="/mark.svg#' + id + '" alt="' + e(alt) + '">'
const official = 'https://portal.utp.edu.pe'
const scheduleButton = (label, cls = '') => '<button class="pt-button ' + cls + '" data-portal="schedule">' + label + '</button>'
const ptIcon = (label, fallback) => sourceIcons[label] || icon(fallback)
const navLinks = [['Inicio', '#home', 'home'], ['Calendario', 'schedule', 'calendar'], ['Cursos', 'https://class.utp.edu.pe/', 'book'], ['Pagos', official + '/pagos', 'gift'], ['Trámites', official + '/tramites', 'brief']]
const itemLink = (title, href, body, cls = '') => '<a class="' + cls + '" href="' + e(href) + '"' + (href.startsWith('https://') ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + body + '</a>'
function portalMenu(name, body, cls = '') {
  return '<details class="pt-menu ' + cls + '"><summary>' + name + '</summary><div class="pt-pop">' + body + '</div></details>'
}
export function layout(s, page, content) {
  const local = menu(s).flatMap(([group, items]) => ['<strong>' + e(group) + '</strong>', ...items.map(k => link(modules[k][0], route(k)))]).join('')
  const demo = s.user.email === 'alumna@demo.utp.test'
  const profile = learner(s) ? route('profile') : route('directory')
  return '<div class="pt-shell"><header class="pt-head">' + portalMenu('☰', local, 'pt-hamb') + itemLink('Inicio', '#home', pic('logo', 'sc-dtBdUo kXlClD', 'UTP +portal'), 'pt-brand') +
    '<div class="pt-account">' + external('ⓘ', 'https://info.utp.edu.pe/') + portalMenu('<span>Hola, ' + e(demo ? 'Juan' : s.user.name.split(' ')[0]) + '<small>' + e(demo ? 'U23217154' : s.user.role === 'teacher' ? 'Docente' : 'Estudiante') + '</small></span>' + (demo ? pic('avatar', 'user__element-avatar', '') : '<b>' + e(s.user.name[0]) + '</b>') + '⌄',
      link('Ver perfil', profile) + external('Cambiar contraseña', 'https://contrasena.utp.edu.pe/Login.aspx') + button('Cerrar sesión', 'logout', {}), 'pt-profile') + '</div></header>' +
    '<nav class="pt-rail">' + navLinks.map(([label, href, i]) => href === 'schedule' ? scheduleButton(ptIcon(label, i) + '<small>' + label + '</small>', 'pt-nav') : itemLink(label, href, ptIcon(label, i) + '<small>' + label + '</small>', 'pt-nav ' + (page === 'home' && label === 'Inicio' ? 'selected' : ''))).join('') +
    portalMenu('•••', [['Eventos', route('news', { kind: 'Evento' }), 'calendar'], ['Refuerzo académico', '#tutorials', 'book'], ['Recursos', '#library', 'brief']].map(([label, url, i]) => itemLink(label, url, ptIcon(label, i) + '<small>' + label + '</small>')).join(''), 'pt-more') +
    '</nav><main id="contenido" tabindex="-1" class="pt-main ' + (page === 'home' ? 'pt-home' : 'pt-module') + '">' + content + '</main></div>'
}
const slides = [
  ['Realiza el pago de tu matrícula', 'Verano 2027', 'Inicio de matrícula regular: 26 de diciembre', 'Conoce cómo pagar tu matrícula aquí', official + '/pagos', 'first'],
  ['¡Se acercan los exámenes', 'Finales!', 'Prepárate para terminar con éxito tu ciclo académico.', 'Revisa tu rol de exámenes aquí', official + '/inicio/examen-rol', 'second'],
  ['Refuerza tus', 'conocimientos', 'Encuentra una tutoría virtual o presencial.', 'Ver tutorías', '#tutorials', 'lamp'],
  ['Explora tu', 'biblioteca', 'Consulta materiales por carrera.', 'Abrir biblioteca', '#library', 'book'],
  ['Noticias y', 'oportunidades', 'Descubre las novedades de tu comunidad.', 'Ver publicaciones', '#news', 'job']]
const portalSlide = n => {
  const [title, accent, subtitle, cta, url, photo] = slides[n]
  return '<div class="pt-slide slide-' + n + '">' + pic(photo, 'pt-banner-art') + '<div class="pt-banner-copy"><h1>' + title + ' <em>' + accent + '</em></h1><p>' + subtitle + '</p>' + (n === 1 ? '<small>Inicio de exámenes finales: Martes 01 de diciembre</small>' : '') + itemLink(cta, url, cta, 'pt-cta') + '</div></div>'
}
const tile = (title, url, art, desc = '') => itemLink(title, url, pic(art) + '<span><b>' + title + '</b>' + (desc ? '<small>' + desc + '</small>' : '') + '</span>', 'pt-tile')
function portalHome() {
  return '<section class="pt-carousel" aria-label="Anuncios" data-slide="0"><div class="pt-frame">' + portalSlide(0) + '</div><button data-step="-1" aria-label="Anterior">❮</button><button data-step="1" aria-label="Siguiente">❯</button><div class="pt-dots">' + slides.map((_, i) => '<button data-index="' + i + '" aria-label="Anuncio ' + (i + 1) + '" aria-pressed="' + (i === 0) + '"></button>').join('') + '</div></section>' +
    '<div class="pt-mode">La modalidad de carrera en que estás inscrito es: <strong>Modalidad A Distancia - 80% Virtual</strong></div>' +
    '<div class="pt-summary"><section><h2>Hoy, <span>29 nov 2026</span> ' + scheduleButton('Ver mi horario') + '</h2><div class="pt-tile container__courses--blank">' + pic('lamp', 'not__pendientes') + 'No hay más pendientes por hoy</div><p>También puedes ver tu ' + itemLink('Rol', official + '/inicio/examen-rol', 'rol de exámenes aquí') + '</p></section><section><h2>Realiza tus trámites y conoce su estado: ' + itemLink('Trámites', official + '/tramites', 'Ir a trámites', 'pt-button') + '</h2>' + tile('Rectificación de nota　 ›', official + '/tramites', 'paper') + '</section></div>' +
    '<h2>Otros enlaces:</h2><div class="pt-grid pt-other">' + itemLink('Ruta', 'https://info.utp.edu.pe/', icon('calendar') + 'Ruta de alumnos nuevos') + itemLink('Información', 'https://www.utp.edu.pe/', icon('campus') + 'Información institucional') + '</div>' +
    '<h2>Matrícula:</h2><div class="pt-grid">' + tile('Cursos y horarios de matrícula Verano 2027', official + '/cursos', 'clock') + '</div>' +
    '<h2>Tus plataformas digitales:</h2><div class="pt-grid pt-platform">' + tile('UTP +info', 'https://info.utp.edu.pe/', 'info', 'Encuentra toda la información de la universidad.') + tile('UTP +class', 'https://class.utp.edu.pe/', 'class', 'Revisa el contenido de tus clases desde tu computadora o celular.') + '</div>' +
    '<h2>Te podría interesar:</h2><div class="pt-grid pt-interest">' + tile('Beneficios', '#benefits', 'gift', 'Disfruta de promociones, descuentos y más en UTP') + tile('Ingresa a biblioteca', '#library', 'book', 'Encuentra recursos, libros y más') + tile('Bolsa de trabajo', route('news', { kind: 'Empleo' }), 'job', 'Encuentra ofertas laborales exclusivas para ti') + tile('Empleabilidad', '#operations', 'work', 'Conoce más sobre tu ruta laboral con UTP') + '</div>'
}
function showSchedule() {
  const badge = (label, type) => '<b class="pt-badge ' + type + '">' + label + '</b>'
  const classes = [['Java Script Avanzado', '10:15 - 11:45'], ['Lenguajes de Programación', '13:45 - 15:15'], ['Formación para la Investigación Sistemas', '18:30 - 20:00']]
  const card = i => '<article>' + badge(i === 1 ? 'Presencial' : 'Virtual en vivo', i === 1 ? 'in' : 'live') + '<strong>' + classes[i][0] + '</strong><span>' + classes[i][1] + '</span><small>' + (i === 1 ? '⌖ A0301' : '◉ Zoom') + '</small></article>'
  const dialog = document.createElement('dialog')
  dialog.className = 'pt-dialog'; dialog.setAttribute('aria-label', 'Mi último horario matriculado')
  dialog.innerHTML = '<button class="pt-close" aria-label="Cerrar horario" autofocus>✕</button><section><h2>Mi último horario matriculado</h2><div class="pt-scroll"><div class="pt-week">' + ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((day, i) => '<div class="pt-day"><header>' + day + '</header>' + (i === 0 ? [0, 2] : i === 2 ? [0, 1, 2] : []).map(card).join('') + '</div>').join('') +
    '<article class="pt-all">' + badge('Virtual 24/7', 'async') + ' Disponible las 24 horas durante el ciclo　 ▣ UTP+class<div><span>Gestión de Proyectos<br>Teoría de Sistemas</span><span>Herramientas para la Comunicación Efectiva<br>Análisis y Diseño de Sistemas de Información</span></div></article></div></div><h3>Modalidad de curso:</h3><aside>' +
    badge('Virtual 24/7', 'async') + '<ul><li>Todo el material disponible 24/7 en UTP+class.</li><li>Tu docente resolverá tus dudas durante el ciclo.</li><li>Conéctate en el momento que más te acomode.</li></ul>' +
    badge('Virtual en vivo', 'live') + '<ul><li>Clases por Zoom en un horario específico.</li><li>Revisa las grabaciones si no puedes conectarte.</li></ul>' + badge('Presencial', 'in') + '<ul><li>Clases en tu campus en un horario específico.</li></ul></aside><p>Tienes acceso a todos tus materiales en ' + external('UTP+class', 'https://class.utp.edu.pe/') + '.</p></section>'
  document.body.append(dialog); dialog.querySelector('button').onclick = () => dialog.close(); dialog.addEventListener('close', () => dialog.remove(), { once: true }); dialog.showModal()
}
document.addEventListener('click', event => {
  const target = event.target.closest('button,summary,a')
  document.querySelectorAll('.pt-menu[open]').forEach(m => { if (!m.contains(event.target) || target?.matches('a,button')) m.open = false })
  if (target?.dataset.portal === 'schedule') showSchedule()
  const carousel = target?.closest('.pt-carousel')
  if (!carousel || !target.matches('[data-index],[data-step]')) return
  const n = target.hasAttribute('data-index') ? Number(target.dataset.index) : (Number(carousel.dataset.slide) + Number(target.dataset.step) + slides.length) % slides.length
  carousel.dataset.slide = n; carousel.querySelector('.pt-frame').innerHTML = portalSlide(n)
  carousel.querySelectorAll('[data-index]').forEach((b, i) => b.setAttribute('aria-pressed', String(n === i)))
})
document.addEventListener('keydown', event => { if (event.key === 'Escape') document.querySelectorAll('.pt-menu[open]').forEach(m => { m.open = false; m.querySelector('summary').focus() }) })
