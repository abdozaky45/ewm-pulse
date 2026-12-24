import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';

import { AppConfig } from '../config/app-config';
import { createLoggerOptions } from './logger-options';

/** Makes Nest's own `Logger` write structured JSON that includes the current request's ID. */
@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({ pinoHttp: createLoggerOptions(config) }),
    }),
  ],
})
export class LoggingModule {}
