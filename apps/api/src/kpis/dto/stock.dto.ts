import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

import type {
  ProductStock,
  Stock,
  StockInUnit,
  StockQuery,
  StorageTypeStock,
} from '../application/get-stock.use-case';
import type { KpiAnswer } from '../application/kpi-answers';
import type { TrendPoint } from '../domain/stock-trend';
import { KpiAnswerDto, TimeRangeDto } from './kpi-answer.dto';
import { KpiQueryDto } from './kpi-query.dto';

export class StockQueryDto extends KpiQueryDto implements StockQuery {
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 50,
    default: 10,
    description: 'How many products to list for each unit.',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  top = 10;
}

export class ProductStockDto implements ProductStock {
  @ApiProperty({ example: 'PRODUCT-0001' })
  productCode!: string;

  @ApiProperty()
  quantity!: number;

  @ApiProperty({ type: 'integer', description: 'In how many bins it is.' })
  binCount!: number;
}

export class StorageTypeStockDto implements StorageTypeStock {
  @ApiProperty({ example: 'WH01' })
  warehouseCode!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '0010',
    description: 'Null for stock that is in no storage type, such as on a forklift.',
  })
  storageTypeCode!: string | null;

  @ApiProperty()
  quantity!: number;

  @ApiProperty({ type: 'integer' })
  binCount!: number;
}

export class StockTrendPointDto implements TrendPoint {
  @ApiProperty({ format: 'date', description: 'A day in the time zone of the settings.' })
  date!: string;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'At the end of the day. Null when it is not known.',
  })
  quantity!: number | null;

  @ApiProperty({ description: 'False for today, whose stock is still changing.' })
  isFinal!: boolean;
}

export class StockInUnitDto implements StockInUnit {
  @ApiProperty({ example: 'PC' })
  unit!: string;

  @ApiProperty({ description: 'All of it, now.' })
  quantity!: number;

  @ApiProperty({ type: [ProductStockDto], description: 'The largest quantity first.' })
  topProducts!: ProductStockDto[];

  @ApiProperty({ type: [StorageTypeStockDto] })
  byStorageType!: StorageTypeStockDto[];

  @ApiProperty({ type: [StockTrendPointDto] })
  trend!: StockTrendPointDto[];
}

export class StockDto extends KpiAnswerDto implements KpiAnswer<Stock> {
  @ApiProperty({ description: 'Of the trend. Everything else is about now.' })
  range!: TimeRangeDto;

  @ApiProperty({
    type: [StockInUnitDto],
    description:
      'One for each unit, because their quantities can’t be added up. The most used first.',
  })
  units!: StockInUnitDto[];
}
