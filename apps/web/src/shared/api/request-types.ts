/** Reads the types that `openapi-typescript` generates: what a route takes and what it returns. */

export type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

/** The routes that support a method. */
export type PathsWith<Paths, M extends Method> = {
  [P in keyof Paths]: Paths[P] extends Record<M, { responses: unknown }> ? P : never;
}[keyof Paths] &
  string;

export type OperationOf<Paths, P extends keyof Paths, M extends Method> =
  Paths[P] extends Record<M, infer Operation> ? Operation : never;

type Json<T> = T extends { content: { 'application/json': infer Body } } ? Body : never;

type BodyOption<Operation> = Operation extends { requestBody: infer RequestBody }
  ? { readonly body: Json<RequestBody> }
  : { readonly body?: never };

type ParameterOptions<Operation> = Operation extends { parameters: infer Parameters }
  ? Pick<Parameters, keyof Parameters & ('path' | 'query')>
  : never;

export type RequestOptions<Operation> = ParameterOptions<Operation> &
  BodyOption<Operation> & { readonly signal?: AbortSignal };

/** Lets a call leave out its options when none of them is required. */
export type OptionsArgument<Options> =
  Partial<Options> extends Options ? [options?: Options] : [options: Options];

type SuccessBody<Operation> = Operation extends { responses: infer Responses }
  ? Json<Responses[keyof Responses & (200 | 201)]>
  : never;

/** What is inside the envelope: the data, or for a list one page of it. */
export type ResultOf<Operation> =
  SuccessBody<Operation> extends { data: infer Items; meta: { pagination: infer Pagination } }
    ? { readonly items: Items; readonly pagination: Pagination }
    : SuccessBody<Operation> extends { data: infer Data }
      ? Data
      : never;
