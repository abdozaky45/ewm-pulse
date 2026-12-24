import { Injectable } from '@nestjs/common';

/** Tells the time. Inject it where a test has to set the time. */
@Injectable()
export class Clock {
  now(): Date {
    return new Date();
  }
}
