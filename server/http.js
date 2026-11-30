export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
export function ensure(condition, status, message) {
  if (!condition) throw new HttpError(status,message)
}
export const found = (value, message = 'Registro no encontrado.') => {
  ensure(value,404,message)
  return value
}
export function str(value, label, min = 1, max = 180) {
  const clean = typeof value === 'string' ? value.trim() : ''
  ensure(clean.length >= min && clean.length <= max,400,
    min ? label + ' debe tener entre ' + min + ' y ' + max + ' caracteres.' : label + ' supera ' + max + ' caracteres.')
  return clean
}
export function int(value,min,max,label) {
  const parsed = typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value)) ? Number(value) : NaN
  ensure(Number.isSafeInteger(parsed) && parsed >= min && parsed <= max,400,label + ' debe estar entre ' + min + ' y ' + max + '.')
  return parsed
}
export function option(value, allowed, label) {
  ensure(allowed.includes(value),400,label + ' no es válido.')
  return value
}
export const id = value => int(value,1,Number.MAX_SAFE_INTEGER,'Identificador')
export function webUrl(value, label, optional = false) {
  const clean = str(value,label,optional?0:1,600)
  if (!clean) return ''
  try {
    const url = new URL(clean)
    if (url.protocol === 'https:' && url.hostname && !url.username && !url.password) return url.href
  } catch {}
  throw new HttpError(400,label + ' debe ser una URL HTTPS válida.')
}
export async function body(req) {
  ensure(req.headers['content-type']?.split(';')[0] === 'application/json',415,'Envía datos JSON.')
  const chunks = []
  let length = 0
  for await (const chunk of req) {
    length += chunk.length
    ensure(length <= 110000,413,'Solicitud demasiado grande.')
    chunks.push(chunk)
  }
  let result
  try { result = JSON.parse(Buffer.concat(chunks)) } catch {}
  ensure(result && typeof result === 'object' && !Array.isArray(result),400,'Los datos enviados no son válidos.')
  return result
}
export const json = (res, status, value) => {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
  res.end(JSON.stringify(value))
}
