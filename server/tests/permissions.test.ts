import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { checkTournamentPermission } from '../src/modules/organizations/permissions.js';
import { OrgMemberRole, UserRole, HostType, TournamentStatus } from '@prisma/client';

describe('Cross-Organization Permission Boundary Tests', () => {
  let userOrgA: string;
  let userOrgB: string;
  let tournamentOrgA: string;
  let tournamentOrgB: string;
  let adminUser: string;
  let selfHostUser: string;
  let selfHostTournament: string;

  beforeAll(async () => {
    // 1. Create Admin
    const admin = await prisma.user.upsert({
      where: { email: 'admin_perm@finalcircle.gg' },
      update: {},
      create: {
        email: 'admin_perm@finalcircle.gg',
        displayName: 'Admin Perm',
        passwordHash: 'hash',
        role: UserRole.ADMIN,
      },
    });
    adminUser = admin.id;

    // 2. Create User A and Org A
    const uA = await prisma.user.upsert({
      where: { email: 'usera@orga.gg' },
      update: {},
      create: { email: 'usera@orga.gg', displayName: 'User A', passwordHash: 'hash' },
    });
    userOrgA = uA.id;

    const orgA = await prisma.organization.upsert({
      where: { name: 'Perm Test Org A' },
      update: {},
      create: {
        name: 'Perm Test Org A',
        ownerId: uA.id,
        members: { create: { userId: uA.id, role: OrgMemberRole.OWNER } },
      },
    });

    const tournA = await prisma.tournament.upsert({
      where: { slug: 'perm-tourn-org-a' },
      update: {},
      create: {
        title: 'Org A Tournament',
        slug: 'perm-tourn-org-a',
        hostType: HostType.ORGANIZATION,
        organizationId: orgA.id,
        startsAt: new Date(Date.now() + 86400000),
        status: TournamentStatus.REGISTRATION_OPEN,
        pointsConfig: {},
      },
    });
    tournamentOrgA = tournA.id;

    // 3. Create User B and Org B
    const uB = await prisma.user.upsert({
      where: { email: 'userb@orgb.gg' },
      update: {},
      create: { email: 'userb@orgb.gg', displayName: 'User B', passwordHash: 'hash' },
    });
    userOrgB = uB.id;

    const orgB = await prisma.organization.upsert({
      where: { name: 'Perm Test Org B' },
      update: {},
      create: {
        name: 'Perm Test Org B',
        ownerId: uB.id,
        members: { create: { userId: uB.id, role: OrgMemberRole.OWNER } },
      },
    });

    const tournB = await prisma.tournament.upsert({
      where: { slug: 'perm-tourn-org-b' },
      update: {},
      create: {
        title: 'Org B Tournament',
        slug: 'perm-tourn-org-b',
        hostType: HostType.ORGANIZATION,
        organizationId: orgB.id,
        startsAt: new Date(Date.now() + 86400000),
        status: TournamentStatus.REGISTRATION_OPEN,
        pointsConfig: {},
      },
    });
    tournamentOrgB = tournB.id;

    // 4. Create Self-Host User & Self-Host Tournament
    const selfUser = await prisma.user.upsert({
      where: { email: 'selfhost@finalcircle.gg' },
      update: {},
      create: {
        email: 'selfhost@finalcircle.gg',
        displayName: 'Self Host User',
        passwordHash: 'hash',
      },
    });
    selfHostUser = selfUser.id;

    const selfTourn = await prisma.tournament.upsert({
      where: { slug: 'perm-self-host-cup' },
      update: {},
      create: {
        title: 'Self Host Cup',
        slug: 'perm-self-host-cup',
        hostType: HostType.SELF_HOSTED,
        hostUserId: selfUser.id,
        startsAt: new Date(Date.now() + 86400000),
        status: TournamentStatus.REGISTRATION_OPEN,
        pointsConfig: {},
      },
    });
    selfHostTournament = selfTourn.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('ALLOWS Owner of Org A to manage tournaments of Org A', async () => {
    const perm = await checkTournamentPermission(userOrgA, tournamentOrgA);
    expect(perm.allowed).toBe(true);
    expect(perm.role).toBe(OrgMemberRole.OWNER);
  });

  it('FORBIDS User of Org A from managing tournaments of Org B', async () => {
    const perm = await checkTournamentPermission(userOrgA, tournamentOrgB);
    expect(perm.allowed).toBe(false);
  });

  it('FORBIDS User of Org B from managing tournaments of Org A', async () => {
    const perm = await checkTournamentPermission(userOrgB, tournamentOrgA);
    expect(perm.allowed).toBe(false);
  });

  it('ALLOWS Platform Admin to manage any tournament regardless of org', async () => {
    const permA = await checkTournamentPermission(adminUser, tournamentOrgA);
    expect(permA.allowed).toBe(true);
    expect(permA.role).toBe('ADMIN');

    const permB = await checkTournamentPermission(adminUser, tournamentOrgB);
    expect(permB.allowed).toBe(true);
    expect(permB.role).toBe('ADMIN');
  });

  it('ALLOWS creator to manage their self-hosted tournament and FORBIDS others', async () => {
    const permSelf = await checkTournamentPermission(selfHostUser, selfHostTournament);
    expect(permSelf.allowed).toBe(true);
    expect(permSelf.role).toBe('HOST_USER');

    const permOther = await checkTournamentPermission(userOrgA, selfHostTournament);
    expect(permOther.allowed).toBe(false);
  });
});
