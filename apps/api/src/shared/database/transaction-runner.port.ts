/**
 * Lets a use case write records that belong together in one transaction, without depending on
 * Prisma. Every repository called inside `work` takes part, including through nested calls.
 *
 * If `work` throws, everything is rolled back and the error is rethrown. Don't call other systems
 * inside it: the transaction stays open while they answer, and their effects can't be rolled back.
 */
export abstract class TransactionRunner {
  abstract run<T>(work: () => Promise<T>): Promise<T>;
}
