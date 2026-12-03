import { Reflector } from '@nestjs/core';
import { Role, Roles, RolesGuard } from '../src/common/auth';

class Sample {
  invite() {}
  @Roles(Role.CLIENT) manage() {}
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());
  const id = '00000000-0000-4000-8000-000000000001';
  const run = (handler: () => void, headers: Record<string, string>) =>
    guard.canActivate({ getHandler: () => handler, getClass: () => Sample, switchToHttp: () => ({ getRequest: () => ({ headers }) }) } as any);

  it('allows a route without @Roles, even with no headers', () => {
    expect(run(Sample.prototype.invite, {})).toBe(true);
  });

  it('gives 401 for missing or bad headers and 403 for a wrong role', () => {
    expect(() => run(Sample.prototype.manage, {})).toThrow(expect.objectContaining({ status: 401 }));
    expect(() => run(Sample.prototype.manage, { 'x-user-id': id })).toThrow(expect.objectContaining({ status: 401 }));
    expect(() => run(Sample.prototype.manage, { 'x-user-id': 'abc', 'x-user-role': 'CLIENT' })).toThrow(expect.objectContaining({ status: 401 }));
    expect(() => run(Sample.prototype.manage, { 'x-user-id': id, 'x-user-role': 'VENDOR' })).toThrow(expect.objectContaining({ status: 403 }));
    expect(run(Sample.prototype.manage, { 'x-user-id': id, 'x-user-role': 'CLIENT' })).toBe(true);
  });
});
