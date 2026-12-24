export interface EnvironmentProblem {
  readonly variable: string;
  readonly problem: string;
}

/** Names the variables at fault, never their values, because a value may be a secret. */
export class InvalidEnvironmentError extends Error {
  constructor(readonly problems: readonly EnvironmentProblem[]) {
    const lines = problems.map(({ variable, problem }) => `  - ${variable}: ${problem}`);
    super(
      ['Invalid environment variables:', ...lines, 'See .env.example for what is expected.'].join(
        '\n',
      ),
    );
    this.name = 'InvalidEnvironmentError';
  }
}
