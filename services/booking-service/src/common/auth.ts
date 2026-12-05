import { CanActivate, createParamDecorator, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { isUUID } from 'class-validator';

export type UserRole = 'CLIENT' | 'VENDOR' | 'PLANNER' | 'ADMIN';
export interface RequestUser { id: string; role: UserRole; }

export const Roles = (...roles: UserRole[]) => SetMetadata('roles', roles);
export const Public = () => SetMetadata('public', true);
export const CurrentUser = createParamDecorator((_: unknown, context: ExecutionContext): RequestUser => context.switchToHttp().getRequest().user);

// Trusts x-user-* headers, so the service must only be reachable through the gateway.
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>('public', targets)) return true;
    const request = context.switchToHttp().getRequest();
    const id = request.headers['x-user-id'];
    const role = request.headers['x-user-role'];
    if (!isUUID(id) || !['CLIENT', 'VENDOR', 'PLANNER', 'ADMIN'].includes(role)) {
      throw new UnauthorizedException('Missing or invalid x-user-id or x-user-role header');
    }
    const allowed = this.reflector.getAllAndOverride<UserRole[]>('roles', targets);
    if (allowed?.length && !allowed.includes(role)) throw new ForbiddenException('Role not allowed');
    request.user = { id: (id as string).toLowerCase(), role };
    return true;
  }
}
