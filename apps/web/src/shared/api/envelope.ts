import type { Schemas } from '@ewm-pulse/contracts';
import { z } from 'zod';

const errorBodySchema: z.ZodType<{
  error: Schemas['ErrorDto'];
  meta: Pick<Schemas['ResponseMetaDto'], 'requestId'>;
}> = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z
      .array(z.object({ path: z.string(), code: z.string(), message: z.string() }))
      .exactOptional(),
  }),
  meta: z.object({ requestId: z.string() }),
});

/** Checks the envelope only. The type of `data` comes from the contracts package. */
const successBodySchema = z.object({
  data: z.unknown().refine((data) => data !== undefined),
  meta: z.object({ requestId: z.string(), pagination: z.unknown().optional() }),
});

export function parseErrorBody(body: unknown) {
  return errorBodySchema.safeParse(body).data;
}

export function parseSuccessBody(body: unknown) {
  return successBodySchema.safeParse(body).data;
}
