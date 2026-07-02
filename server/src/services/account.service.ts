import { prisma } from '../utils/db';
import { eventBus } from '../events/eventBus';

export class AccountService {
  static async createAccount(data: {
    ownerId?: string;
    classification: string;
    type: string;
    name: string;
    openingBalance?: number;
    currency?: string;
  }) {
    const account = await prisma.account.create({
      data: {
        ownerId: data.ownerId,
        classification: data.classification,
        type: data.type,
        name: data.name,
        openingBalance: data.openingBalance || 0,
        currency: data.currency || 'INR',
        status: 'ACTIVE',
      }
    });

    eventBus.publish({
      eventType: 'AccountCreated',
      parentId: data.ownerId || 'SYSTEM',
      triggerSource: 'SYSTEM',
      payload: {
        accountId: account.id,
        ownerId: account.ownerId || undefined,
        classification: account.classification,
        type: account.type,
        name: account.name
      }
    });

    return account;
  }

  static async getAccountsByOwner(ownerId: string) {
    let accounts = await prisma.account.findMany({
      where: { ownerId }
    });

    const isChild = await prisma.child.findUnique({ where: { id: ownerId } });
    if (!isChild) {
      return accounts;
    }

    // Auto-create Main Balance if missing
    const hasMain = accounts.some(a => a.type === 'MAIN_BALANCE');
    if (!hasMain) {
      const mainAcc = await this.createAccount({
        ownerId,
        classification: 'ASSET',
        type: 'MAIN_BALANCE',
        name: 'Digital Wallet',
        openingBalance: Number(isChild.openingBalance),
        currency: 'INR'
      });
      accounts.push(mainAcc);
    }

    // Auto-create Cash Wallet if missing
    const hasCash = accounts.some(a => a.type === 'CASH_WALLET');
    if (!hasCash) {
      const cashAcc = await this.createAccount({
        ownerId,
        classification: 'WALLET',
        type: 'CASH_WALLET',
        name: 'Cash Wallet',
        currency: 'INR'
      });
      accounts.push(cashAcc);
    }

    return accounts;
  }

}
