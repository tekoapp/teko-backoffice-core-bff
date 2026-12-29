import { Module } from '@nestjs/common';
import { PanelService } from './panel.service.js';

@Module({ providers: [PanelService], exports: [PanelService] })
export class OperationsModule {}
