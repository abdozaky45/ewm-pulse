import type { MessageKey } from '@/shared/i18n';

type Reason = Extract<MessageKey, `unusedFilter.${string}`>;

/** Filters that change nothing on a page, each with the message that says why. */
export interface UnusedFilters {
  readonly warehouse?: Reason;
  readonly range?: Reason;
}
