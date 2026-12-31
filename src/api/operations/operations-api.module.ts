import { Module } from '@nestjs/common';
import { OperationsModule } from '../../modules/operations/operations.module.js';
import { PanelController } from './panel.controller.js';
import { UsersController } from './users.controller.js';
import { ProfessionalsController } from './professionals.controller.js';

@Module({
  imports: [OperationsModule],
  controllers: [PanelController, UsersController, ProfessionalsController],
})
export class OperationsApiModule {}
