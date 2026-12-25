/** Which form of a word a number needs. English has two, Arabic has six. */
type PluralForm = Intl.LDMLPluralRule;

/** One text for each form. `other` is for all numbers without a form of their own. */
export type PluralMessage = Readonly<Partial<Record<PluralForm, string>> & { other: string }>;

/** A text with gaps for values, such as `As of {time}`. The gap `{count}` decides the form of a plural. */
export type Message = string | PluralMessage;

type GapsIn<Text> = Text extends `${string}{${infer Name}}${infer Rest}`
  ? Name | GapsIn<Rest>
  : never;

/** The names of the gaps, in all of its forms. */
export type GapsOf<M> = GapsIn<M extends string ? M : M[keyof M]>;
