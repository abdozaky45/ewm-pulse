import { ApiProperty } from '@nestjs/swagger';

import type { SapStatus } from '../application/get-sap-status.use-case';

export class SapStatusDto implements SapStatus {
  @ApiProperty({ example: 'mock', description: 'The value of SAP_ADAPTER.' })
  adapter!: string;

  @ApiProperty({ example: 'localhost:3110', description: 'Host and port of the SAP system.' })
  host!: string;

  @ApiProperty()
  reachable!: boolean;

  @ApiProperty({ type: Number, nullable: true, example: 12 })
  latencyMs!: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Why SAP cannot be used, when it is not reachable.',
  })
  problem!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The same as a code, such as SAP_TIMEOUT.',
  })
  problemCode!: string | null;

  @ApiProperty({ format: 'date-time', description: 'The result can be a few seconds old.' })
  checkedAt!: string;
}
