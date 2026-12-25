import { Injectable, Logger } from '@nestjs/common';

import { AppError } from '../../shared/errors/app-error';
import { SapEwmPort } from '../ports/sap-ewm.port';

/** However many people watch the status, SAP gets one request in this time. */
export const STATUS_MAX_AGE_MS = 10_000;

export interface SapStatus {
  readonly adapter: string;
  readonly host: string;
  readonly reachable: boolean;
  /** How long SAP took to answer, or `null` when it didn't. */
  readonly latencyMs: number | null;
  /** Why SAP can't be used, or `null` when it can. */
  readonly problem: string | null;
  /** The same for a program, such as `SAP_TIMEOUT`. */
  readonly problemCode: string | null;
  readonly checkedAt: string;
}

/**
 * Tells which SAP system is in use and whether it answers. An unreachable SAP is a normal result and
 * not an error: the dashboard works without it, from its own data.
 */
@Injectable()
export class GetSapStatusUseCase {
  private readonly logger = new Logger(GetSapStatusUseCase.name);
  private latest: { readonly validUntil: number; readonly status: Promise<SapStatus> } | undefined;
  private wasReachable = true;

  constructor(private readonly sap: SapEwmPort) {}

  execute(): Promise<SapStatus> {
    const now = Date.now();
    if (!this.latest || now >= this.latest.validUntil) {
      this.latest = { validUntil: now + STATUS_MAX_AGE_MS, status: this.check() };
    }
    return this.latest.status;
  }

  private async check(): Promise<SapStatus> {
    const checkedAt = new Date().toISOString();
    const answer = await this.sap.checkConnection().catch(asAppError);
    const failure = answer instanceof AppError ? answer : undefined;

    this.logChange(failure);
    return {
      ...this.sap.source,
      reachable: !failure,
      latencyMs: answer instanceof AppError ? null : Math.round(answer),
      problem: failure?.message ?? null,
      problemCode: failure?.code ?? null,
      checkedAt,
    };
  }

  /** Only when it changes. The status is asked for again and again. */
  private logChange(failure: AppError | undefined): void {
    if (failure && this.wasReachable) {
      const { code, diagnostics, cause } = failure;
      this.logger.warn({ msg: `SAP can't be used: ${code}`, diagnostics, err: cause });
    } else if (!failure && !this.wasReachable) {
      this.logger.log('SAP can be used again');
    }
    this.wasReachable = !failure;
  }
}

function asAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }
  throw error;
}
