import { GuestsService } from '../src/guests/guests.service';

describe('GuestsService', () => {
  const guest = () => ({ id: 'g1', name: 'A', email: 'a@example.com', phone: null, inviteToken: 'tok' });
  const publish = jest.fn();
  const make = (repo: object, baseUrl?: string) => new GuestsService(repo as any, { get: () => baseUrl } as any, { publish } as any);
  beforeEach(() => publish.mockReset().mockResolvedValue(true));

  it('fails the reminder when the message could not be queued', async () => {
    publish.mockResolvedValue(false);
    const repo = { find: async () => [{ id: 'g1', name: 'A', rsvpStatus: 'PENDING', inviteToken: 'tok' }] };
    await expect(make(repo).remind('e1')).rejects.toMatchObject({ status: 503 });
  });

  it('publishes one reminder for pending guests only, and none when there are none', async () => {
    let guests = [{ ...guest(), rsvpStatus: 'PENDING' }, { ...guest(), id: 'g2', rsvpStatus: 'YES' }];
    const service = make({ find: async () => guests });
    expect(await service.remind('e1')).toEqual({ reminded: 1 });
    expect(publish.mock.calls).toEqual([['guest.reminder.requested', { eventId: 'e1', guests: [{ guestId: 'g1', name: 'A', email: 'a@example.com', phone: null, inviteLink: 'http://localhost:3000/api/invite/tok' }] }]]);
    guests = [];
    expect(await service.remind('e1')).toEqual({ reminded: 0, message: 'No pending guests' });
    expect(publish).toHaveBeenCalledTimes(1);
  });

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

  it('turns grouped rows into a headcount, with zeros for missing statuses', async () => {
    const rows = [{ status: 'YES', count: '2', size: '5' }, { status: 'PENDING', count: '3', size: '3' }];
    const builder: any = {};
    for (const method of ['select', 'addSelect', 'where', 'groupBy']) builder[method] = () => builder;
    builder.getRawMany = async () => rows;
    expect(await make({ createQueryBuilder: () => builder }).headcount('e1')).toEqual({ eventId: 'e1', totalInvited: 5, pending: 3, yes: 2, no: 0, maybe: 0, confirmedAttendees: 5 });
  });

  it('stores party size 0 for NO, and 1 when it is left out', async () => {
    const service = make({ findOneBy: async () => guest(), save: async (g: unknown) => g });
    expect(await service.rsvp('tok', { rsvpStatus: 'NO' as any, partySize: 4 })).toMatchObject({ partySize: 0, respondedAt: expect.any(Date) });
    expect(await service.rsvp('tok', { rsvpStatus: 'YES' as any })).toMatchObject({ partySize: 1, mealPreference: null });
  });

  it('publishes guest.invited for each new guest, and guest.rsvp.received for a reply', async () => {
    const adding = make({ create: (g: unknown) => g, save: async () => [guest(), { ...guest(), id: 'g2' }] });
    await adding.add('e1', []);
    expect(publish.mock.calls.map(([key, p]) => [key, p.guestId, p.eventId])).toEqual([['guest.invited', 'g1', 'e1'], ['guest.invited', 'g2', 'e1']]);
    publish.mockClear();
    const replying = make({ findOneBy: async () => ({ ...guest(), eventId: 'e1' }), save: async (g: unknown) => g });
    await replying.rsvp('tok', { rsvpStatus: 'YES' as any, partySize: 2 });
    expect(publish).toHaveBeenCalledWith('guest.rsvp.received', { guestId: 'g1', eventId: 'e1', name: 'A', rsvpStatus: 'YES', partySize: 2 });
  });

  it('gives 404 for a missing guest', async () => {
    const service = make({ findOneBy: async () => null, delete: async () => ({ affected: 0 }) });
    await expect(service.update('g1', {})).rejects.toMatchObject({ status: 404 });
    await expect(service.remove('g1')).rejects.toMatchObject({ status: 404 });
  });
});
