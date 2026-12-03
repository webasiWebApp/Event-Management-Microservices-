import { CanActivate, createParamDecorator, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export enum Role { CLIENT = 'CLIENT', VENDOR = 'VENDOR', PLANNER = 'PLANNER', ADMIN = 'ADMIN' }
export interface RequestUser { id: string; role: Role; }

export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);

// Undefined values on public routes: only rely on this where @Roles is set.
export const CurrentUser = createParamDecorator((_: unknown, context: ExecutionContext): RequestUser => {
  const { headers } = context.switchToHttp().getRequest();
  return { id: headers['x-user-id'], role: headers['x-user-role'] };
});

// A route without @Roles is PUBLIC. Headers are trusted, so only the gateway may reach this service.
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowed = this.reflector.getAllAndOverride<Role[]>('roles', [context.getHandler(), context.getClass()]);
    if (!allowed) return true;
    const { headers } = context.switchToHttp().getRequest();
    const role = headers['x-user-role'];
    // Any non-empty id: other services call with their name, such as "notification-service".
    if (!role || !headers['x-user-id']) throw new UnauthorizedException('Missing x-user-id or x-user-role header');
    if (!allowed.includes(role)) throw new ForbiddenException('Role not allowed');
    return true;
  }
}
