import { ApiProperty } from '@nestjs/swagger';

import type { Readiness } from '../application/check-readiness.use-case';

export class ReadinessDto implements Readiness {
  @ApiProperty({ enum: ['up'] })
  database!: 'up';

  @ApiProperty({ enum: ['up'] })
  redis!: 'up';
}
