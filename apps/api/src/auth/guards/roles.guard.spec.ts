import { describe, expect, it, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { RolesGuard } from './roles.guard.js';
import type { AuthService } from '../auth.service.js';
import type { Reflector } from '@nestjs/core';
import type { ExecutionContext } from '@nestjs/common';

describe('RolesGuard',()=>{
 const setup=(role:string,allowed:string[])=>{
  const request={cookies:{session:'token'},user:undefined};
  const auth={authenticate:vi.fn().mockResolvedValue({id:'1',role})};
  const reflector={getAllAndOverride:()=>allowed};
  const context={switchToHttp:()=>({getRequest:()=>request}),getHandler:()=>null,getClass:()=>null};
  return {guard:new RolesGuard(auth as unknown as AuthService,reflector as unknown as Reflector),context:context as unknown as ExecutionContext,request};
 };
 it('permite el rol autorizado',async()=>{const {guard,context,request}=setup('ADMIN',['ADMIN']);expect(await guard.canActivate(context)).toBe(true);expect(request.user).toBeDefined();});
 it('rechaza un rol distinto',async()=>{const {guard,context}=setup('CLIENTE',['ADMIN']);await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);});
});
