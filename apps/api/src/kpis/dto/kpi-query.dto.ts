import { applyDecorators } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, Length, ValidateBy } from 'class-validator';

import { findTimeZone } from '../../shared/time/local-time';
import type { KpiQuery } from '../application/kpi-answers';
import { type Moment, RANGE_PRESETS, type RangePreset } from '../domain/time-range';

/** The query of every KPI, so that a page can send the same one everywhere. Extend it to add options. */
export class KpiQueryDto implements KpiQuery {
  @ApiPropertyOptional({ example: 'WH01', description: 'Without it, all warehouses.' })
  @IsOptional()
  @Length(1, 4)
  warehouseCode?: string;

  @ApiPropertyOptional({
    enum: RANGE_PRESETS,
    enumName: 'RangePreset',
    description:
      'The time to look at. Without a preset or `from`, `last7Days`, and `last30Days` for the stock. ' +
      'Has no effect on KPIs about now.',
  })
  @IsOptional()
  @IsIn(RANGE_PRESETS)
  preset?: RangePreset;

  @ApiPropertyOptional({
    type: String,
    example: '2026-03-01',
    description:
      'Instead of a preset, a day or a moment, such as `2026-03-01T06:00:00+01:00`. A day begins at ' +
      'midnight in `timeZone`. At most 366 days before `to`.',
  })
  @IsOptional()
  @IsMoment()
  from?: Moment;

  @ApiPropertyOptional({
    type: String,
    example: '2026-03-08',
    description:
      'Like `from`. Not part of the range, so 8 March ends it with 7 March. Without it, now.',
  })
  @IsOptional()
  @IsMoment()
  to?: Moment;

  @ApiPropertyOptional({
    example: 'Europe/Berlin',
    description: 'When a day begins. Without it, the time zone in the settings of the API.',
  })
  @IsOptional()
  @IsTimeZone()
  timeZone?: string;
}

/**
 * A day, or a time that means the same everywhere. Without an offset, that would be read in the time zone of the
 * server.
 */
function IsMoment(): PropertyDecorator {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) => toMoment(value)),
    ValidateBy({
      name: 'isMoment',
      validator: {
        validate: (value) =>
          value instanceof Date ? !Number.isNaN(value.getTime()) : isRealDay(String(value)),
        defaultMessage: () =>
          '$property must be a day, such as 2026-03-01, or a time with an offset, such as ' +
          '2026-03-01T00:00:00+01:00',
      },
    }),
  );
}

function toMoment(value: unknown): unknown {
  const text = String(value);
  const [, day] =
    /^(\d{4}-\d\d-\d\d)T\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.exec(text) ?? [];
  return day !== undefined && isRealDay(day) ? new Date(text) : value;
}

/** JavaScript takes 30 February for 2 March. */
function isRealDay(day: string): boolean {
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) {
    return false;
  }
  const midnight = Date.parse(day);
  return !Number.isNaN(midnight) && new Date(midnight).toISOString().startsWith(day);
}

function IsTimeZone(): PropertyDecorator {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) => findTimeZone(String(value)) ?? value),
    ValidateBy({
      name: 'isTimeZone',
      validator: {
        validate: (value) => findTimeZone(String(value)) !== undefined,
        defaultMessage: () => '$property must be a time zone, such as Europe/Berlin',
      },
    }),
  );
}
