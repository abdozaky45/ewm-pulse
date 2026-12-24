import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Min, ValidateNested } from 'class-validator';

import { AppError } from '../../errors/app-error';
import { GlobalValidationPipe } from '../validation.pipe';

class ItemDto {
  @IsInt()
  @Min(1)
  quantity!: number;
}

class OrderDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ValidateNested({ each: true })
  @Type(() => ItemDto)
  items!: ItemDto[];
}

class ParamsDto {
  @IsString()
  warehouseId!: string;
}

const UUID = '01a2a931-ce03-7628-8b89-39d1b533238a';
const pipe = new GlobalValidationPipe();
const validateBody = (body: unknown) =>
  pipe.transform(body, { type: 'body', metatype: OrderDto, data: undefined });
const validateParam = (name: string, value: unknown) =>
  pipe.transform(value, { type: 'param', metatype: String, data: name });

async function detailsOf(validation: Promise<unknown>): Promise<string[]> {
  const error: unknown = await validation.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  if (!(error instanceof AppError)) {
    throw new Error('expected an AppError');
  }
  expect(error.kind).toBe('validation');
  return (error.details ?? []).map(({ path, code }) => `${path}: ${code}`).sort();
}

describe('GlobalValidationPipe', () => {
  it('returns an instance of the DTO when the body is valid', async () => {
    await expect(validateBody({ name: 'A', items: [{ quantity: 1 }] })).resolves.toBeInstanceOf(
      OrderDto,
    );
  });

  it('reports every problem at once, with the path of each field', async () => {
    const body = { name: '', items: [{ quantity: 1 }, { quantity: 0.5 }], extra: true };

    await expect(detailsOf(validateBody(body))).resolves.toEqual([
      'extra: whitelistValidation',
      'items.1.quantity: isInt',
      'items.1.quantity: min',
      'name: isNotEmpty',
    ]);
  });

  it('reports missing fields when there is no body', async () => {
    await expect(detailsOf(validateBody(undefined))).resolves.toContain('name: isString');
  });

  describe('route parameters', () => {
    it.each(['id', 'warehouseId'])('rejects %s when it is not a UUID', async (name) => {
      await expect(detailsOf(validateParam(name, '42'))).resolves.toEqual([`${name}: isUuid`]);
      await expect(validateParam(name, UUID)).resolves.toBe(UUID);
    });

    it('checks IDs in a params DTO that forgot to', async () => {
      const metadata = { type: 'param', metatype: ParamsDto, data: undefined } as const;

      await expect(detailsOf(pipe.transform({ warehouseId: '42' }, metadata))).resolves.toEqual([
        'warehouseId: isUuid',
      ]);
    });

    it('leaves other parameters alone', async () => {
      await expect(validateParam('code', 'WH-01')).resolves.toBe('WH-01');
      await expect(validateParam('paid', 'no')).resolves.toBe('no');
    });
  });
});
