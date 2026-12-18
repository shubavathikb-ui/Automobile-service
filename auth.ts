import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { adminUsers } from '../db/schema.ts';

export interface AdminRecord {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
  isActive: boolean;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  admin?: AdminRecord;
}

export const requireFirebaseAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token' });
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  try {
    const email = (req.user.email ?? '').toLowerCase();
    const uid = req.user.uid;

    const existingByUid = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.uid, uid))
      .limit(1);

    let adminRow = existingByUid[0];

    if (!adminRow && email) {
      const existingByEmail = await db
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.email, email))
        .limit(1);

      if (existingByEmail[0]) {
        const updated = await db
          .update(adminUsers)
          .set({
            uid,
            displayName: req.user.name ?? existingByEmail[0].displayName,
            updatedAt: new Date(),
          })
          .where(eq(adminUsers.id, existingByEmail[0].id))
          .returning();
        adminRow = updated[0];
      }
    }

    if (!adminRow || !adminRow.isActive) {
      res.status(403).json({
        error: 'Forbidden: Your account does not have administrator permissions for XYZ Automobile Service Centre.',
      });
      return;
    }

    req.admin = adminRow;
    next();
  } catch (error) {
    console.error('Admin verification failed:', error);
    res.status(500).json({ error: 'Unable to verify administrator privileges.' });
  }
};
