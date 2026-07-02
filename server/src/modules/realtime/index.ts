import { Server, Socket } from 'socket.io';
import { verifyToken } from '../../utils/jwt';

let io: Server;

export function initServer(server: any) {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    }
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.headers['authorization']?.split(' ')[1];
    if (!token) {
      return next(new Error('Authentication error'));
    }
    try {
      const decoded = verifyToken(token);
      socket.data.user = decoded;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user;
    console.log(`[RealTime] User connected: ${user.userId} (${user.role})`);

    // Join rooms
    // Family room is based on parentId (if parent, it's their userId. if child, it's their parentId)
    const familyId = user.role === 'parent' ? user.userId : user.parentId;
    if (familyId) {
      socket.join(`family:${familyId}`);
    }

    // Role-specific room
    socket.join(`${user.role}:${user.userId}`);
    // Individual room
    socket.join(`user:${user.userId}`);

    socket.on('disconnect', () => {
      console.log(`[RealTime] User disconnected: ${user.userId}`);
    });
  });
}

export function register(eventBus: any) {
  // Catch all events using a special event listener, or explicitly list them.
  // We can listen to specific financial events to broadcast.
  const broadcastEvents = [
    'TransactionCreated',
    'TransactionUpdated',
    'TransactionCorrected',
    'BudgetUpdated',
    'BudgetThresholdReached',
    'LowBalanceDetected',
    'LargeExpenseDetected',
    'ChildCreated',
    'ChildUpdated',
    'FinancialHealthChanged',
    'NotificationCreated',
    'MoneyMovementCreated',
    'LedgerUpdated'
  ];

  for (const eventName of broadcastEvents) {
    eventBus.on(eventName, (event: any) => {
      if (!io) return;
      
      const parentId = event.parentId;
      const childId = event.childId;
      
      // Determine target rooms
      // If parentId is present, we can broadcast to the family room
      if (parentId) {
        io.to(`family:${parentId}`).emit(eventName, event);
      } else if (childId) {
        // Fallback to child specific room if no parentId (rare based on our schema)
        io.to(`child:${childId}`).emit(eventName, event);
      } else {
        // Global broadcast (should generally be avoided)
        // io.emit(eventName, event);
      }
    });
  }
}
