import type { Request, Response, NextFunction } from 'express';
import { organizationsService } from './organizations.service.js';

export async function createOrgController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await organizationsService.createOrganization(req.user!.id, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getOrgController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await organizationsService.getOrganizationById(req.params.id as string);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getMyOrgsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await organizationsService.getMyOrganizations(req.user!.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function addOrgMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await organizationsService.addMember(
      req.params.id as string,
      req.user!.id,
      req.body,
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function removeOrgMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await organizationsService.removeMember(
      req.params.id as string,
      req.user!.id,
      req.params.memberId as string,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function verifyOrgController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await organizationsService.verifyOrganization(
      req.params.id as string,
      req.user!.id,
      req.body,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
