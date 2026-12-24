import {
  type ArgumentMetadata,
  Injectable,
  type ValidationError,
  ValidationPipe,
} from '@nestjs/common';
import { isUUID } from 'class-validator';

import type { ErrorDetail } from '../errors/app-error';
import { Errors } from '../errors/errors';

/**
 * Validates every request and reports all problems at once, each with its field path.
 *
 * It also checks route parameters by name: `id`, and anything ending in `Id`, must be a UUID. A bad
 * ID is therefore always a 400 and never reaches the database, even if a route forgets to check.
 */
@Injectable()
export class GlobalValidationPipe extends ValidationPipe {
  constructor() {
    super({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: (errors) => Errors.validation(undefined, { details: toDetails(errors) }),
    });
  }

  override async transform(value: unknown, metadata: ArgumentMetadata): Promise<unknown> {
    if (metadata.type === 'param') {
      assertIdsAreUuids(value, metadata.data);
    }
    return (await super.transform(value, metadata)) as unknown;
  }
}

/** Handles both `@Param('id') id: string` and `@Param() params: SomeDto`. */
function assertIdsAreUuids(value: unknown, name: string | undefined): void {
  const params = name === undefined ? Object.entries(value ?? {}) : [[name, value] as const];
  const details = params
    .filter(([key, id]) => /^id$|Id$/.test(key) && !isUUID(id))
    .map(([path]) => ({ path, code: 'isUuid', message: `${path} must be a UUID` }));

  if (details.length > 0) {
    throw Errors.validation(undefined, { details });
  }
}

/** Flattens class-validator's tree: a bad quantity in the first item becomes `items.0.quantity`. */
function toDetails(errors: readonly ValidationError[], parent = ''): ErrorDetail[] {
  return errors.flatMap(({ property, constraints = {}, children = [] }) => {
    const path = `${parent}${property}`;
    const own = Object.entries(constraints).map(([code, message]) => ({ path, code, message }));
    return [...own, ...toDetails(children, `${path}.`)];
  });
}
