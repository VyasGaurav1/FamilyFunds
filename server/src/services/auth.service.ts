import { prisma } from '../utils/db';
import { hashPassword, comparePassword } from '../utils/password';
import { generateToken, generateRefreshToken, verifyToken } from '../utils/jwt';
import { ConflictError, UnauthorizedError, NotFoundError } from '../utils/errors';

export class AuthService {
  async registerParent(name: string, email: string, password: string) {
    const existing = await prisma.parent.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await hashPassword(password);
    const parent = await prisma.parent.create({
      data: { name, email, passwordHash },
      select: { id: true, name: true, email: true, createdAt: true },
    });

    return parent;
  }

  async login(identifier: string, password: string, role: 'parent' | 'child') {
    if (role === 'parent') {
      return this.loginParent(identifier, password);
    } else {
      return this.loginChild(identifier, password);
    }
  }

  async refresh(refreshToken: string) {
    try {
      const payload = verifyToken(refreshToken);
      const token = generateToken({ userId: payload.userId, role: payload.role, parentId: payload.parentId });
      const newRefreshToken = generateRefreshToken({ userId: payload.userId, role: payload.role, parentId: payload.parentId });
      return { token, refreshToken: newRefreshToken };
    } catch (error) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }
  }

  private async loginParent(email: string, password: string) {
    const parent = await prisma.parent.findUnique({ where: { email } });
    if (!parent) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isValid = await comparePassword(password, parent.passwordHash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = generateToken({ userId: parent.id, role: 'parent' });
    const refreshToken = generateRefreshToken({ userId: parent.id, role: 'parent' });
    return {
      token,
      refreshToken,
      user: {
        id: parent.id,
        name: parent.name,
        email: parent.email,
        role: 'parent' as const,
      },
    };
  }

  private async loginChild(username: string, password: string) {
    const child = await prisma.child.findUnique({ where: { username } });
    if (!child) {
      throw new UnauthorizedError('Invalid username or password');
    }

    const isValid = await comparePassword(password, child.passwordHash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid username or password');
    }

    const token = generateToken({
      userId: child.id,
      role: 'child',
      parentId: child.parentId,
    });
    const refreshToken = generateRefreshToken({ userId: child.id, role: 'child', parentId: child.parentId });
    return {
      token,
      refreshToken,
      user: {
        id: child.id,
        name: child.name,
        username: child.username,
        role: 'child' as const,
      },
    };
  }

  async getProfile(userId: string, role: 'parent' | 'child') {
    if (role === 'parent') {
      const parent = await prisma.parent.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true, createdAt: true },
      });
      if (!parent) throw new NotFoundError('Parent not found');
      return { ...parent, role: 'parent' as const };
    } else {
      const child = await prisma.child.findUnique({
        where: { id: userId },
        select: { id: true, name: true, username: true, createdAt: true },
      });
      if (!child) throw new NotFoundError('Child not found');
      return { ...child, role: 'child' as const };
    }
  }
}

export const authService = new AuthService();
