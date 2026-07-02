import { describe, it, expect, vi } from 'vitest';
import { MovementService } from './movement.service';
import { prisma } from '../utils/db';

vi.mock('../utils/db', () => ({
  prisma: {
    account: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    $transaction: vi.fn(),
  }
}));

describe('MovementService', () => {
  describe('processMovement validation', () => {
    it('throws error if neither source nor destination is provided', async () => {
      await expect(MovementService.processMovement({
        type: 'BANK_TRANSFER',
        sourceProvider: 'MANUAL',
        businessReason: 'TEST',
        amount: 100,
      })).rejects.toThrow('Movement must have at least a source or destination account.');
    });
  });
});
