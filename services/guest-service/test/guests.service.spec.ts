import { GuestsService } from '../src/guests/guests.service';

describe('GuestsService', () => {
  const guest = () => ({ id: 'g1', name: 'A', email: 'a@example.com', phone: null, inviteToken: 'tok' });
  const make = (repo: object, baseUrl?: string) => new GuestsService(repo as any, { get: () => baseUrl } as any);

  it('builds the invite link from PUBLIC_BASE_URL, with a default', async () => {
    const repo = { find: async () => [guest()] };
    expect((await make(repo).list('e1'))[0].inviteLink).toBe('http://localhost:3000/api/invite/tok');
    expect((await make(repo, 'https://x.lk/').list('e1'))[0].inviteLink).toBe('https://x.lk/api/invite/tok');
  });

  it('will not leave a guest without email and phone', async () => {
    const repo = { findOneBy: async () => guest(), save: jest.fn() };
    await expect(make(repo).update('g1', { email: null })).rejects.toMatchObject({ status: 400 });
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('gives 404 for a missing guest', async () => {
    const service = make({ findOneBy: async () => null, delete: async () => ({ affected: 0 }) });
    await expect(service.update('g1', {})).rejects.toMatchObject({ status: 404 });
    await expect(service.remove('g1')).rejects.toMatchObject({ status: 404 });
  });
});
