import Transaction from '@/models/Transaction';
import RecurringTransaction from '@/models/RecurringTransaction';
import { addDays, addWeeks, addMonths, addYears, isBefore, isSameDay, startOfDay } from 'date-fns';

export async function processRecurringTransactions(userId: string) {
    const today = startOfDay(new Date());

    // Find active rules due today or in the past
    // We filter by userId and Active status
    const rules = await RecurringTransaction.find({
        userId,
        active: true,
        isDeleted: { $ne: true },
        nextDueDate: { $lte: today }
    });

    let processedCount = 0;
    const createdTransactions = [];

    for (const rule of rules) {
        let currentDueDate = startOfDay(new Date(rule.nextDueDate));
        let modifications = 0;

        // Safety Break: Don't generate more than 365 transactions per rule in one go
        // This prevents infinite loops if someone sets a "daily" rule for a date 10 years ago
        const SAFETY_LIMIT = 365;

        // "Catch-up" logic: Generate transactions for every missed period up to today
        while ((isBefore(currentDueDate, today) || isSameDay(currentDueDate, today)) && modifications < SAFETY_LIMIT) {

            // 1. Create the transaction
            const newTransaction = await Transaction.create({
                userId,
                amount: rule.amount,
                type: rule.type.toUpperCase(),
                category: rule.category,
                description: rule.description + ` (Recurring)`, // Mark as recurring
                date: currentDueDate,
                isRecurring: true,
                recurringRuleId: rule._id
            });
            createdTransactions.push(newTransaction);
            processedCount++;

            // 2. Update rule pointers
            rule.lastProcessed = currentDueDate;

            // 3. Calculate next due date
            switch (rule.frequency) {
                case 'daily':
                    currentDueDate = addDays(currentDueDate, 1);
                    break;
                case 'weekly':
                    currentDueDate = addWeeks(currentDueDate, 1);
                    break;
                case 'monthly':
                    currentDueDate = addMonths(currentDueDate, 1);
                    break;
                case 'yearly':
                    currentDueDate = addYears(currentDueDate, 1);
                    break;
            }

            modifications++;
        }

        // Save the updated rule state
        rule.nextDueDate = currentDueDate;
        await rule.save();
    }

    return { processedCount, createdTransactions };
}
