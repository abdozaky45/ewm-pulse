import { type SubmitEvent, useId, useState } from 'react';

import { useTimeZone } from '@/features/sync';
import { t } from '@/shared/i18n';
import { addDays, todayIn } from '@/shared/lib/days';
import { zoneName } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';

import { type DateRange, type Days, findProblem, lengthOf } from '../lib/filter-params';

interface CustomRangeFormProps {
  /** Where to begin. */
  range: DateRange;
  onApply: (days: Days) => void;
}

/** Any first and last day. */
export function CustomRangeForm({ range, onApply }: CustomRangeFormProps) {
  const timeZone = useTimeZone();
  const today = todayIn(timeZone);
  const [days, setDays] = useState<Days>(
    'preset' in range ? { from: addDays(today, 1 - lengthOf(range)), to: today } : range,
  );
  const [problem, setProblem] = useState<string>();
  const problemId = useId();

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const found = findProblem(days) ?? (days.from > today ? t('filters.inFuture') : undefined);
    setProblem(found);
    if (found === undefined) {
      onApply(days);
    }
  };

  return (
    // The form explains problems itself, with the same words in every browser.
    <form noValidate onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {(['from', 'to'] as const).map((name) => (
          <Label key={name} className="flex-col items-start gap-1.5">
            {t(name === 'from' ? 'filters.firstDay' : 'filters.lastDay')}
            <Input
              type="date"
              className="h-8 px-2 font-normal"
              max={today}
              value={days[name]}
              aria-invalid={problem !== undefined}
              aria-describedby={problem && problemId}
              onChange={({ target }) => {
                setDays({ ...days, [name]: target.value });
              }}
            />
          </Label>
        ))}
      </div>
      {problem && (
        <p id={problemId} role="alert" className="text-critical-text text-xs">
          {problem}
        </p>
      )}
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-xs">
          {t('filters.daysIn', { zone: zoneName(timeZone) })}
        </p>
        <Button type="submit" size="sm">
          {t('filters.apply')}
        </Button>
      </div>
    </form>
  );
}
