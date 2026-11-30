import { e, layout, loginView, menu, route, views } from './views.js'

const app = document.querySelector('#app')
const toast = document.querySelector('#toast')
let demoMode = false
let session = null
let renderId = 0
let toastTimer
let messagesTimer

async function api(path,data) {
  const response = await fetch('/api/'+path,data===undefined?{}:{
    method:'POST',
    headers:{'Content-Type':'application/json','X-Campus-Request':'1'},
    body:JSON.stringify(data)
  })
  const payload = await response.json()
  if (!response.ok) throw Object.assign(new Error(payload.error || 'No se pudo completar la operación.'),{status:response.status})
  return payload
}

function notify(message,error = false) {
  clearTimeout(toastTimer)
  toast.textContent = message
  toast.classList.toggle('is-error',error)
  toast.hidden = false
  toastTimer = setTimeout(()=>{ toast.hidden = true },5000)
}

function showLogin() {
  session = null
  renderId++
  clearInterval(messagesTimer)
  app.innerHTML = loginView(demoMode)
}

function locationState() {
  const [page,search] = location.hash.slice(1).split('?',2)
  return {page:page || 'home',params:new URLSearchParams(search)}
}

function allow(page,params) {
  return page==='home' || menu(session).some(([,items])=>items.includes(page)) ||
    (page==='profile' && Boolean(params.get('student')))
}

async function render(navigate = false) {
  if (!session) return
  clearInterval(messagesTimer)
  const current = ++renderId
  const {page:requested,params} = locationState()
  const page = allow(requested,params)?requested:'home'
  const query = params.size?'?'+params.toString():''
  try {
    if (page==='news' && params.get('open') && /^\d+$/.test(params.get('open'))) {
      await api('viewArticle',{id:params.get('open')}).catch(error=>{
        if (error.status!==404) throw error
      })
    }
    const data = await api(page+query)
    if (current!==renderId) return
    if (session.user.role==='student' && page==='home') session.balance = data.stats.tokens
    if (session.user.role==='student' && page==='rewards') session.balance = data.balance
    app.innerHTML = layout(session,page,views[page](session,data,params))
    const transcript = app.querySelector('.messages')
    if (transcript) {
      transcript.scrollTop = transcript.scrollHeight
      let last = data.messages.at(-1)?.id
      messagesTimer = setInterval(async () => {
        if (document.hidden) return
        try {
          const update = await api(page+query)
          if (current!==renderId || update.messages.at(-1)?.id===last) return
          const template = document.createElement('template')
          template.innerHTML = views[page](session,update,params)
          const newLog = template.content.querySelector('.messages')
          if (newLog && transcript.isConnected && transcript.innerHTML!==newLog.innerHTML) {
            const atBottom = transcript.scrollHeight-transcript.scrollTop-transcript.clientHeight<40
            transcript.replaceChildren(...newLog.childNodes)
            last = update.messages.at(-1)?.id
            if (atBottom) transcript.scrollTop = transcript.scrollHeight
          }
        } catch (error) {
          if (current===renderId && error.status===401) showLogin()
        }
      },6000)
    }
    if (navigate) {
      document.querySelector('#contenido').focus({preventScroll:true})
      window.scrollTo(0,0)
    }
  } catch (error) {
    if (current!==renderId) return
    if (error.status===401) return showLogin()
    app.innerHTML = layout(session,page,'<div class="panel"><h1>Este módulo no está disponible</h1><p>'+e(error.message)+'</p><a class="button ghost" href="#home">Volver al inicio</a></div>')
  }
}

async function mutate(action,data,trigger) {
  if (action==='reload') return render()
  if (trigger.disabled) return
  trigger.disabled = true
  const current = renderId
  try {
    const result = await api(action,data)
    if (action==='logout') {
      history.replaceState(null,'',location.pathname)
      showLogin()
      notify(result.message)
      return
    }
    if (['redeem','unlock'].includes(action)) session = await api('session')
    notify(result.message)
    if (current!==renderId) return
    if (action==='tutorialCreate' && locationState().params.has('request')) {
      history.replaceState(null,'',route('tutorials'))
    }
    if (action==='article' && locationState().params.has('project')) {
      history.replaceState(null,'',route('news'))
    }
    await render()
  } catch (error) {
    if (error.status===401) showLogin()
    notify(error.message,true)
  } finally {
    trigger.disabled = false
  }
}

app.addEventListener('submit',async event=>{
  const form = event.target
  if (!(form instanceof HTMLFormElement)) return
  event.preventDefault()
  const trigger = event.submitter || form.querySelector('button[type="submit"]')
  const data = Object.fromEntries(new FormData(form))
  if (form.id==='login-form') {
    const errorBox = document.querySelector('#login-error')
    if (trigger.disabled) return
    errorBox.hidden = true
    trigger.disabled = true
    try {
      session = await api('login',data)
      history.replaceState(null,'','#home')
      await render(true)
    } catch (error) {
      errorBox.textContent = error.message
      errorBox.hidden = false
    } finally {
      trigger.disabled = false
    }
    return
  }
  if (form.dataset.form==='filter') {
    const target = route(locationState().page,Object.fromEntries(Object.entries(data).filter(([,value])=>value.trim())))
    if (target===location.hash) await render()
    else location.hash = target
    return
  }
  if (form.dataset.form==='grade') [data.student,data.course]=JSON.parse(data.registration)
  if (form.dataset.form==='review') data.ai = data.ai==='yes'
  if (form.dataset.form) await mutate(form.dataset.form,data,trigger)
})

app.addEventListener('click',async event=>{
  const demo = event.target.closest('[data-demo]')
  if (demo) {
    const form = document.querySelector('#login-form')
    form.elements.email.value = demo.dataset.demo+'@demo.utp.test'
    form.elements.password.value = 'Campus2026!'
    form.querySelector('button[type="submit"]').focus()
    return
  }
  const toggle = event.target.closest('#toggle-menu')
  if (toggle) {
    const open = app.querySelector('.shell').classList.toggle('menu-open')
    toggle.setAttribute('aria-expanded',String(open))
    toggle.setAttribute('aria-label',open?'Ocultar menú':'Mostrar menú')
    return
  }
  const nav = event.target.closest('.nav-item')
  if (nav && nav.hash===location.hash && app.querySelector('.shell.menu-open')) app.querySelector('#toggle-menu').click()
  const button = event.target.closest('[data-action]')
  if (!button) return
  const action = button.dataset.action
  if (action==='closeCohort' && !window.confirm('¿Cerrar el grupo? Las calificaciones del periodo quedarán bloqueadas.')) return
  if (action==='tutorialState' && !window.confirm('¿Actualizar el estado de esta tutoría?')) return
  await mutate(action,JSON.parse(button.dataset.payload || '{}'),button)
})

window.addEventListener('hashchange',()=>render(true))
document.querySelector('.skip').addEventListener('click',event=>{
  const main = document.querySelector('#contenido')
  if (!main) return
  event.preventDefault()
  main.focus()
})
try {
  ;({demoMode} = await api('config'))
  session = await api('session')
  await render()
} catch (error) {
  showLogin()
  if (error.status!==401) notify(error.message,true)
}
