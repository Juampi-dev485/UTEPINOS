import { upgradePilot } from './pilot.js'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { createHash, randomBytes } from 'node:crypto'
import { one, run, seed, verifyPassword, hashPassword } from './store.js'
import { get, post, lookup, pdfFor } from './modules.js'
import { body, json, ensure, str, HttpError } from './http.js'

const demoMode = process.env.DEMO_MODE !== '0'
if (demoMode) {
  await seed()
  await upgradePilot()
}
const port = Number(process.env.PORT || 3000)
const host = process.env.HOST || '127.0.0.1'
const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : ''
const age = 8 * 3600
const maxAttempts = 12
const attemptWindow = 5 * 60 * 1000
const attempts = new Map()
const dummyHash = hashPassword(randomBytes(24).toString('hex'))
const digest = token => createHash('sha256').update(token).digest('hex')
const sessionCookie = (value, seconds) => 'campus_session=' + value + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + seconds + secure
const sessionToken = req => (req.headers.cookie || '').match(/(?:^|;\s*)campus_session=([0-9a-f]{64})(?:;|$)/)?.[1]
const publicFiles = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'application/javascript; charset=utf-8']],
  ['/views.js', ['views.js', 'application/javascript; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/campus.webp', ['campus.webp', 'image/webp']],
  ['/mark.svg', ['mark.svg', 'image/svg+xml']]
])

async function login(req, res, b) {
  const email = str(b.email, 'Correo', 5, 160).toLowerCase()
  const password = str(b.password, 'Contraseña', 1, 160)
  const now = Date.now()
  const key = req.socket.remoteAddress || 'local'
  const record = attempts.get(key)
  const recent = record && now - record.time < attemptWindow ? record : { time: now, count: 0 }
  ensure(recent.count < maxAttempts, 429, 'Espera unos minutos antes de volver a intentar.')
  const user = await one('SELECT * FROM users WHERE email=?', email)
  const correct = verifyPassword(password, user?.password || dummyHash)
  if (!user || !correct || (!demoMode && user.email.endsWith('@demo.utp.test'))) {
    attempts.set(key, { time: recent.time, count: recent.count + 1 })
    throw new HttpError(401, 'Correo o contraseña incorrectos.')
  }
  attempts.delete(key)
  await run('DELETE FROM sessions WHERE expires<=?', now)
  const old = sessionToken(req)
  if (old) await run('DELETE FROM sessions WHERE hash=?', digest(old))
  const token = randomBytes(32).toString('hex')
  await run('INSERT INTO sessions VALUES (?,?,?)', digest(token), user.id, now + age * 1000)
  res.setHeader('Set-Cookie', sessionCookie(token, age))
  return json(res, 200, await lookup(user))
}

const sweeper = setInterval(() => {
  for (const [key, value] of attempts) if (Date.now() - value.time >= attemptWindow) attempts.delete(key)
}, attemptWindow)
sweeper.unref()

async function api(req, res, url) {
  const { pathname, searchParams } = url
  const isPost = req.method === 'POST'
  ensure(isPost || req.method === 'GET', 405, 'Método no permitido.')
  if (!isPost && pathname === '/api/config') return json(res, 200, { demoMode })
  if (isPost) {
    ensure(req.headers['x-campus-request'] === '1' && req.headers['sec-fetch-site'] !== 'cross-site', 403, 'Origen de solicitud no permitido.')
    if (pathname === '/api/login') return await login(req, res, await body(req))
  }
  const token = sessionToken(req)
  const user = token && await one('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=? AND s.expires>?', digest(token), Date.now())
  ensure(user && (demoMode || !user.email.endsWith('@demo.utp.test')), 401, 'Ingresa con tu cuenta para continuar.')
  if (isPost && pathname === '/api/logout') {
    await run('DELETE FROM sessions WHERE hash=?', digest(token))
    res.setHeader('Set-Cookie', sessionCookie('', 0))
    return json(res, 200, { message: 'Sesión cerrada.' })
  }
  if (!isPost && pathname === '/api/session') return json(res, 200, await lookup(user))
  const pdf = !isPost && pathname.match(/^\/api\/pdf\/(\d+)$/)
  if (pdf) {
    const { file, content } = await pdfFor(user, pdf[1])
    res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline; filename="' + file + '"', 'Cache-Control': 'private, no-store' })
    return res.end(content)
  }
  const name = pathname.slice('/api/'.length)
  const handlers = isPost ? post : get
  ensure(Object.hasOwn(handlers, name), 404, 'Ruta no encontrada.')
  if (isPost) return json(res, 200, { message: await handlers[name](user, await body(req)) })
  return json(res, 200, await handlers[name](user, searchParams))
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
  try {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname.startsWith('/api/')) return await api(req, res, url)
    ensure(req.method === 'GET' || req.method === 'HEAD', 405, 'Método no permitido.')
    const file = publicFiles.get(url.pathname)
    ensure(file, 404, 'Página no encontrada.')
    const [name, type] = file
    const bytes = await readFile(new URL('../public/' + name, import.meta.url))
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': bytes.length, 'Cache-Control': 'no-cache' })
    res.end(req.method === 'HEAD' ? undefined : bytes)
  } catch (error) {
    if (res.headersSent) return res.end()
    if (!(error instanceof HttpError)) console.error(error)
    json(res, error instanceof HttpError ? error.status : 500, { error: error instanceof HttpError ? error.message : 'Ocurrió un error en el servidor.' })
  }
})
server.listen(port, host, () => console.log('UTEPINOS disponible en http://' + host + ':' + server.address().port))
