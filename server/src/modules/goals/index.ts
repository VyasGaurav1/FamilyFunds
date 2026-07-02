import { prisma } from '../../utils/db';

export function register(eventBus: any) {
  eventBus.on('TransactionCreated', async (event: any) => {
    try {
      const { childId, payload } = event;
      
      if (payload.type === 'CREDIT') {
        // Find an active goal to fund
        const activeGoal = await prisma.goal.findFirst({
          where: { childId, isCompleted: false },
          orderBy: { createdAt: 'asc' }
        });

        if (activeGoal) {
          const newAmount = Number(activeGoal.currentAmount) + payload.amount;
          const isCompleted = newAmount >= Number(activeGoal.targetAmount);

          await prisma.goal.update({
            where: { id: activeGoal.id },
            data: { 
              currentAmount: newAmount,
              isCompleted
            }
          });

          console.log(`[Goal Module] Added ${payload.amount} to goal ${activeGoal.name}. Completed: ${isCompleted}`);

          if (isCompleted) {
            // Emitting event back into the bus
            eventBus.publish({
              eventType: 'ActivityLogged', // Or GoalCompletedEvent if defined
              parentId: event.parentId,
              childId: childId,
              triggerSource: 'Goal_Engine',
              payload: {
                title: `Goal Met: ${activeGoal.name}!`,
                type: 'GOAL_MET'
              }
            });
          }
        }
      }
    } catch (error) {
      console.error('[Goal Module]', error);
    }
  });
}
