import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import type { CreateOrgInput, AddOrgMemberInput, VerifyOrgInput } from './organizations.schemas.js';
import { OrgMemberRole, OrganizationStatus } from '@prisma/client';

export class OrganizationsService {
  async createOrganization(userId: string, input: CreateOrgInput) {
    const existing = await prisma.organization.findUnique({
      where: { name: input.name },
    });

    if (existing) {
      throw new AppError('An organization with this name already exists', 409);
    }

    const org = await prisma.organization.create({
      data: {
        name: input.name,
        description: input.description,
        ownerId: userId,
        status: OrganizationStatus.PENDING,
        members: {
          create: {
            userId,
            role: OrgMemberRole.OWNER,
          },
        },
      },
      include: {
        members: {
          include: {
            user: { select: { id: true, displayName: true, email: true } },
          },
        },
      },
    });

    return org;
  }

  async getOrganizationById(id: string) {
    const org = await prisma.organization.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, displayName: true, email: true } },
        members: {
          include: {
            user: { select: { id: true, displayName: true, email: true } },
          },
        },
        tournaments: {
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            startsAt: true,
          },
        },
      },
    });

    if (!org) {
      throw new AppError('Organization not found', 404);
    }

    return org;
  }

  async getMyOrganizations(userId: string) {
    const orgs = await prisma.organization.findMany({
      where: {
        members: { some: { userId } },
      },
      include: {
        members: {
          include: {
            user: { select: { id: true, displayName: true, email: true } },
          },
        },
      },
    });
    return orgs;
  }

  async addMember(orgId: string, ownerId: string, input: AddOrgMemberInput) {
    const org = await prisma.organization.findUnique({
      where: { id: orgId },
      include: { members: true },
    });

    if (!org) {
      throw new AppError('Organization not found', 404);
    }

    if (org.ownerId !== ownerId) {
      throw new AppError('Only the organization owner can invite staff members', 403);
    }

    const targetUser = await prisma.user.findUnique({
      where: { email: input.userEmail.toLowerCase() },
    });

    if (!targetUser) {
      throw new AppError(
        `User with email "${input.userEmail}" not found. User must register first.`,
        404,
      );
    }

    const alreadyMember = org.members.some((m) => m.userId === targetUser.id);
    if (alreadyMember) {
      throw new AppError('This user is already a member of this organization', 409);
    }

    const member = await prisma.organizationMember.create({
      data: {
        organizationId: orgId,
        userId: targetUser.id,
        role: input.role,
      },
      include: {
        user: { select: { id: true, displayName: true, email: true } },
      },
    });

    return member;
  }

  async removeMember(orgId: string, ownerId: string, memberId: string) {
    const org = await prisma.organization.findUnique({
      where: { id: orgId },
      include: { members: true },
    });

    if (!org) {
      throw new AppError('Organization not found', 404);
    }

    if (org.ownerId !== ownerId) {
      throw new AppError('Only the organization owner can remove staff members', 403);
    }

    const member = org.members.find((m) => m.id === memberId);
    if (!member) {
      throw new AppError('Member not found in this organization', 404);
    }

    if (member.role === OrgMemberRole.OWNER) {
      throw new AppError('The organization owner cannot be removed', 400);
    }

    await prisma.organizationMember.delete({
      where: { id: memberId },
    });

    return { message: 'Staff member removed successfully' };
  }

  async verifyOrganization(orgId: string, adminId: string, input: VerifyOrgInput) {
    const org = await prisma.organization.findUnique({
      where: { id: orgId },
    });

    if (!org) {
      throw new AppError('Organization not found', 404);
    }

    const updated = await prisma.organization.update({
      where: { id: orgId },
      data: {
        status: input.status,
        verifiedAt: input.status === OrganizationStatus.VERIFIED ? new Date() : null,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: adminId,
        action: `ORGANIZATION_${input.status}`,
        entityType: 'Organization',
        entityId: orgId,
        metadata: { newStatus: input.status },
      },
    });

    return updated;
  }
}

export const organizationsService = new OrganizationsService();
