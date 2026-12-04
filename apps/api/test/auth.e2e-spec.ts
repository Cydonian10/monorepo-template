import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import cookie from '@fastify/cookie';
import { vi } from 'vitest';
import { AuthController } from '../src/auth/auth.controller.js';
import { AuthService } from '../src/auth/auth.service.js';
import { GoogleOidcClient } from '../src/auth/providers/google-oidc.client.js';
import { GoogleAccountResolver } from '../src/auth/providers/google-account.resolver.js';
import { OidcFlowStore } from '../src/auth/services/oidc-flow.store.js';
import { EmailVerificationService } from '@nestjs/authentication';
import { UnauthorizedException } from '@nestjs/common';

const user={id:'user-1',email:'ana@example.com',role:'CLIENTE',emailVerified:false,createdAt:new Date(),person:{id:'person-1',name:'Ana',lastName:null,phone:null,document:null,birthDate:null,residence:null}};
describe('Auth HTTP con dependencias simuladas',()=>{
 let app:NestFastifyApplication;
 const auth={register:vi.fn(),login:vi.fn(),authenticate:vi.fn(),byId:vi.fn(),session:vi.fn()};
 const google={start:vi.fn(),finish:vi.fn()};
 const accounts={resolve:vi.fn()};
 const flows={put:vi.fn(),take:vi.fn()};
 beforeEach(async()=>{
  vi.resetAllMocks();
  const mod=await Test.createTestingModule({controllers:[AuthController],providers:[{provide:AuthService,useValue:auth},{provide:GoogleOidcClient,useValue:google},{provide:GoogleAccountResolver,useValue:accounts},{provide:OidcFlowStore,useValue:flows},{provide:EmailVerificationService,useValue:{send:vi.fn()}}]}).compile();
  app=mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.register(cookie);await app.init();await app.getHttpAdapter().getInstance().ready();
 });
 afterEach(async()=>{await app.close();});
 const origin={origin:'http://localhost:4200'};
 it('establece cookie HttpOnly y devuelve usuario sin token',async()=>{
  auth.login.mockResolvedValue({token:'token-de-prueba',user});
  const res=await app.inject({method:'POST',url:'/auth/login',headers:origin,payload:{email:'ana@example.com',password:'clave123'}});
  expect(res.statusCode).toBe(200);expect(res.json().email).toBe(user.email);expect(res.body).not.toContain('token-de-prueba');
  expect(res.headers['set-cookie']).toContain('HttpOnly');expect(res.headers['set-cookie']).toContain('SameSite=Lax');
 });
 it('rechaza solicitudes de otro origen y datos inválidos',async()=>{
  const wrong=await app.inject({method:'POST',url:'/auth/login',headers:{origin:'https://otro.example'},payload:{email:'ana@example.com',password:'clave123'}});
  expect(wrong.statusCode).toBe(403);expect(auth.login).not.toHaveBeenCalled();
  const invalid=await app.inject({method:'POST',url:'/auth/register',headers:origin,payload:{email:'invalido',name:'',password:'x'}});
  expect(invalid.statusCode).toBe(400);expect(auth.register).not.toHaveBeenCalled();
 });
 it('lee la cookie para consultar la sesión y rechaza credenciales inválidas',async()=>{
  auth.authenticate.mockResolvedValueOnce(user).mockRejectedValueOnce(new UnauthorizedException());
  const good=await app.inject({method:'GET',url:'/auth/me',headers:{cookie:'session=abc'}});
  expect(good.statusCode).toBe(200);expect(good.json().person.name).toBe('Ana');expect(auth.authenticate).toHaveBeenCalledWith('abc');
  const bad=await app.inject({method:'GET',url:'/auth/me'});expect(bad.statusCode).toBe(401);
 });
 it('borra la cookie al cerrar sesión',async()=>{
  const res=await app.inject({method:'POST',url:'/auth/logout',headers:origin});expect(res.statusCode).toBe(200);expect(res.headers['set-cookie']).toMatch(/session=;/);
 });
 it('vincula el callback de Google al navegador e inicia sesión',async()=>{
  google.start.mockResolvedValue({url:'https://accounts.google.com/example',verifier:'verifier',nonce:'nonce'});
  const started=await app.inject({method:'GET',url:'/auth/oidc/google/login'});
  expect(started.statusCode).toBe(302);
  const cookieHeader=String(started.headers['set-cookie']).split(';')[0];
  const state=google.start.mock.calls[0][0] as string;
  expect(flows.put).toHaveBeenCalledWith(state,'login',expect.objectContaining({browserHash:state}),600000);
  flows.take.mockResolvedValue({verifier:'verifier',nonce:'nonce'});
  google.finish.mockResolvedValue({subject:'google-1',email:'ana@example.com'});
  accounts.resolve.mockResolvedValue('user-1');auth.byId.mockResolvedValue(user);auth.session.mockResolvedValue({token:'google-session',user});
  const callback=await app.inject({method:'GET',url:`/auth/oidc/google/callback?code=ok&state=${state}`,headers:{cookie:cookieHeader}});
  expect(callback.statusCode).toBe(302);expect(callback.headers.location).toBe('http://localhost:4200');
  expect(String(callback.headers['set-cookie'])).toContain('session=google-session');
 });
 it('acepta la ruta de callback configurada con prefijo y exige la cookie',async()=>{
  const prefixed=await app.inject({method:'GET',url:'/api/v1/auth/oidc/google/callback?code=abc&state=xyz'});
  expect(prefixed.statusCode).toBe(401);
 });
 it('rechaza el callback Google sin cookie vinculada',async()=>{
  const res=await app.inject({method:'GET',url:'/auth/oidc/google/callback?code=abc&state=xyz'});
  expect(res.statusCode).toBe(401);expect(google.finish).not.toHaveBeenCalled();
 });
});
