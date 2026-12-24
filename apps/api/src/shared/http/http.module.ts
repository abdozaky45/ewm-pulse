import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';

import { EnvelopeInterceptor } from './envelope.interceptor';
import { GlobalExceptionFilter } from './exception.filter';
import { GlobalValidationPipe } from './validation.pipe';

/** Registers the behaviour every route gets without asking for it. */
@Module({
  providers: [
    { provide: APP_PIPE, useClass: GlobalValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: EnvelopeInterceptor },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
  ],
})
export class HttpModule {}
