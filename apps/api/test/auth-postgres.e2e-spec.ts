import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import cookie from '@fastify/cookie';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../src/app.module.js';

describe('Auth con PostgreSQL',()=>{
 let app:NestFastifyApplication;let db:DataSource;
 const email=`prueba-${randomUUID()}@example.com`;
 const origin={origin:process.env.APP_URL ?? 'http://localhost:4200'};
 beforeAll(async()=>{
  const mod=await Test.createTestingModule({imports:[AppModule]}).compile();
  app=mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.register(cookie);await app.init();await app.getHttpAdapter().getInstance().ready();db=app.get(DataSource);
 },30000);
 afterAll(async()=>{if(db) await db.query('DELETE FROM users WHERE email = $1',[email]);if(app) await app.close();});
 it('registra, protege, inicia y cierra una sesión',async()=>{
  const input={name:'Prueba',email,password:'clave-segura-123'};
  const registered=await app.inject({method:'POST',url:'/auth/register',headers:origin,payload:input});
  expect(registered.statusCode).toBe(201);expect(registered.json().role).toBe('CLIENTE');expect(registered.json().person.name).toBe('Prueba');
  const duplicate=await app.inject({method:'POST',url:'/auth/register',headers:origin,payload:input});expect(duplicate.statusCode).toBe(409);
  const bad=await app.inject({method:'POST',url:'/auth/login',headers:origin,payload:{email,password:'incorrecta'}});expect(bad.statusCode).toBe(401);
  const login=await app.inject({method:'POST',url:'/auth/login',headers:origin,payload:{email,password:input.password}});expect(login.statusCode).toBe(200);
  const session=String(login.headers['set-cookie']).split(';')[0];expect(session).toMatch(/^session=/);
  const me=await app.inject({method:'GET',url:'/auth/me',headers:{cookie:session}});expect(me.statusCode).toBe(200);expect(me.json().email).toBe(email);
  const logout=await app.inject({method:'POST',url:'/auth/logout',headers:origin});expect(logout.statusCode).toBe(200);expect(String(logout.headers['set-cookie'])).toMatch(/session=;/);
 },30000);
});
