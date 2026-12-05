import { formatAuditLogEntry, enrichAndFormatAuditLogs } from './activity-formatter';

describe('ActivityFormatter', () => {
  it('converts raw member update JSON into a clean human-readable summary', () => {
    const rawJson = JSON.stringify({
      firstName: 'Veerababu',
      lastName: 'Chavvakula',
      profilePicture: '[MEDIA]',
      gender: 'MALE',
      bloodGroup: 'O+',
      nationality: null,
      mobile: '9848045906',
      branch: 'Main Branch',
      memberId: 'AFE-267',
      addresses: [{ city: 'Hyderabad', state: 'Telangana' }],
    });

    const formatted = formatAuditLogEntry({
      action: 'UPDATE',
      resource: '/api/members/24452180-99af-46a3-98b9-ba8741b65f5e',
      details: rawJson,
      createdAt: '2026-12-05T03:09:57.302Z',
      user: { name: 'Owner User', email: 'atlasfitnesselite@gmail.com' },
    });

    expect(formatted.module).toBe('Members');
    expect(formatted.title).toBe('Updated Member Profile');
    expect(formatted.summary).toContain('Veerababu Chavvakula (AFE-267)');
    expect(formatted.summary).toContain('Ph: 9848045906');
    expect(formatted.summary).not.toContain('{');
    expect(formatted.summary).not.toContain('[MEDIA]');
    expect(formatted.summary).not.toContain('null');
  });

  it('resolves member and plan names for subscription renewals', async () => {
    const prismaMock: any = {
      member: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: '24452180-99af-46a3-98b9-ba8741b65f5e',
            memberId: 'AFE-267',
            firstName: 'Veerababu',
            lastName: 'Chavvakula',
            mobile: '9848045906',
          },
        ]),
      },
      membershipPlan: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'eb21bfd2-f626-41a6-b94b-121d067a2fcc',
            name: '1 Month Standard',
            durationInMonths: 1,
          },
        ]),
      },
    };

    const result = await enrichAndFormatAuditLogs(prismaMock, [
      {
        action: 'CREATE',
        resource: '/api/subscriptions/renew',
        details: JSON.stringify({
          memberId: '24452180-99af-46a3-98b9-ba8741b65f5e',
          planId: 'eb21bfd2-f626-41a6-b94b-121d067a2fcc',
          mode: 'IMMEDIATE_CHANGE',
          customDurationMonths: 1,
          createInvoice: true,
          amount: 2999,
        }),
        createdAt: '2026-12-05T03:10:00.000Z',
      },
    ]);

    expect(result[0].title).toBe('Renewed / Changed Membership Plan');
    expect(result[0].summary).toContain('Veerababu Chavvakula (AFE-267)');
    expect(result[0].summary).toContain('Plan: 1 Month Standard');
    expect(result[0].summary).toContain('Plan Change');
    expect(result[0].summary).toContain('1 Month');
    expect(result[0].summary).toContain('₹2,999');
    expect(result[0].summary).toContain('Invoice generated');
    expect(result[0].summary).not.toContain('24452180');
  });

  it('parses truncated JSON details gracefully without failing or letting nested fields overwrite mobile', () => {
    const truncated =
      '{"firstName":"Veerababu","lastName":"Chavvakula","mobile":"9848045906","emergencyContacts":[{"name":"Manikanta","mobile":"7729057773"}],"height":"173","notes":[],"subscriptions';

    const formatted = formatAuditLogEntry({
      action: 'UPDATE',
      resource: '/api/members/24452180-99af-46a3-98b9-ba8741b65f5e',
      details: truncated,
      createdAt: new Date(),
    });

    expect(formatted.summary).toContain('Veerababu Chavvakula');
    expect(formatted.summary).toContain('Ph: 9848045906');
    expect(formatted.summary).not.toContain('7729057773');
    expect(formatted.summary).not.toContain('{"firstName"');
  });
});
