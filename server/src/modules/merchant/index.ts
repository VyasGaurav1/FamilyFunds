import { prisma } from '../../utils/db';

export function register(eventBus: any) {
  eventBus.on('MerchantDetected', async (event: any) => {
    try {
      const { merchant, transactionId } = event.payload;

      // Lookup merchant in knowledge base
      let mapping = await prisma.merchantMapping.findFirst({
        where: { merchantName: { equals: merchant, mode: 'insensitive' } }
      });

      if (mapping) {
        if (mapping.confidence >= 0.8) {
          eventBus.publish({
            eventType: 'CategoryDetected',
            parentId: event.parentId,
            childId: event.childId,
            triggerSource: 'Merchant_Intelligence',
            payload: {
              transactionId,
              merchant,
              category: mapping.mappedCategory,
              confidence: mapping.confidence
            }
          });
        } else {
          eventBus.publish({
            eventType: 'CategoryReviewRequired',
            parentId: event.parentId,
            childId: event.childId,
            triggerSource: 'Merchant_Intelligence',
            payload: {
              transactionId,
              merchant,
              suggestedCategory: mapping.mappedCategory,
              confidence: mapping.confidence
            }
          });
        }
      } else {
        // Unknown merchant. Insert with low confidence and request review.
        // We'll guess a category based on some basic rules.
        let guessedCategory = 'Other';
        const lowerMerchant = merchant.toLowerCase();
        if (lowerMerchant.includes('netflix') || lowerMerchant.includes('spotify')) guessedCategory = 'Entertainment';
        if (lowerMerchant.includes('uber') || lowerMerchant.includes('ola')) guessedCategory = 'Travel';
        if (lowerMerchant.includes('swiggy') || lowerMerchant.includes('zomato')) guessedCategory = 'Food';
        if (lowerMerchant.includes('amazon') || lowerMerchant.includes('flipkart')) guessedCategory = 'Shopping';

        mapping = await prisma.merchantMapping.create({
          data: {
            merchantName: merchant,
            mappedCategory: guessedCategory,
            confidence: 0.5,
            isReviewed: false
          }
        });

        eventBus.publish({
          eventType: 'CategoryReviewRequired',
          parentId: event.parentId,
          childId: event.childId,
          triggerSource: 'Merchant_Intelligence',
          payload: {
            transactionId,
            merchant,
            suggestedCategory: guessedCategory,
            confidence: 0.5
          }
        });
      }
    } catch (err) {
      console.error('[MerchantIntelligence] Error:', err);
    }
  });

  // Also listen for Category Reviews explicitly accepted by the user
  eventBus.on('CategoryReviewed', async (event: any) => {
    // In a real system we'd update the MerchantMapping based on user input
  });
}
