import { Module } from '@nestjs/common';

import { AppConfig } from '../shared/config/app-config';
import { createSapEwmAdapter } from './adapters/create-sap-ewm.adapter';
import { GetSapStatusUseCase } from './application/get-sap-status.use-case';
import { SapController } from './controller/sap.controller';
import { SapEwmPort } from './ports/sap-ewm.port';

@Module({
  controllers: [SapController],
  providers: [
    GetSapStatusUseCase,
    {
      provide: SapEwmPort,
      inject: [AppConfig],
      useFactory: ({ sap }: AppConfig) => createSapEwmAdapter(sap),
    },
  ],
  exports: [SapEwmPort],
})
export class EwmModule {}
