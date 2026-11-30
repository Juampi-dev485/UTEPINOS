// Ejecutar localmente desde una terminal autorizada para administrar cuentas del piloto.
import {hashPassword,one,run,transaction,closeStore} from './store.js'
import {createInterface} from 'node:readline/promises'
import {stdin,stdout} from 'node:process'
import {randomBytes} from 'node:crypto'

const io=createInterface({input:stdin,output:stdout})
try {
  const ask=async label=>(await io.question(label+' > ')).trim()
  const email=(await ask('Correo institucional verificado')).toLowerCase()
  const name=await ask('Nombres y apellidos')
  const role=await ask('Rol (student o teacher)')
  const campus=await ask('Código de sede')
  const career=await ask('Código de carrera')
  const cycle=role==='student'?Number(await ask('Ciclo (1 a 10)')):null
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>160||!name||name.length>180||!['teacher','student'].includes(role)||
    (role==='student'&&(!Number.isInteger(cycle)||cycle<1||cycle>10))) throw new Error('Datos de cuenta no válidos.')
  const editor=role==='student' && ['COM','MAR'].includes(career) && await ask('Asignar edición del canal (si/no)')==='si'
  const manager=role==='teacher' && await ask('Asignar coordinación de sede (si/no)')==='si'
  const password=randomBytes(16).toString('base64url')
  await transaction(async()=>{
    if(await one('SELECT id FROM users WHERE email=?',email)) throw new Error('El correo ya está registrado.')
    const result=await run('INSERT INTO users(email,name,password,role,campus,career,cycle,editor) VALUES(?,?,?,?,?,?,?,?)',
      email,name,hashPassword(password),role,campus,career,cycle,Number(editor))
    if(manager) await run('INSERT INTO campus_managers VALUES(?)',result.insertId)
  })
  console.log('Cuenta creada. Entrega esta contraseña por un canal privado:',password)
} catch(error) {
  console.error(error.sqlMessage || error.message)
  process.exitCode=1
} finally {
  io.close()
  await closeStore()
}
