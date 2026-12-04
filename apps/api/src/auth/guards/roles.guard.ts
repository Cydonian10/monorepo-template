import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from '../auth.service.js';
import { UserRole } from '../../users/enums/user-role.enum.js';

export const Roles = (...roles:UserRole[]) => SetMetadata('roles',roles);
@Injectable()
export class RolesGuard implements CanActivate {
 constructor(private readonly auth:AuthService,private readonly reflector:Reflector) {}
 async canActivate(context:ExecutionContext) {
  const request=context.switchToHttp().getRequest<{cookies:Record<string,string|undefined>;user?:unknown}>();
  const user=await this.auth.authenticate(request.cookies.session);
  const roles=this.reflector.getAllAndOverride<UserRole[]>('roles',[context.getHandler(),context.getClass()]) ?? [];
  if(roles.length && !roles.includes(user.role)) throw new ForbiddenException();
  request.user=user;
  return true;
 }
}
