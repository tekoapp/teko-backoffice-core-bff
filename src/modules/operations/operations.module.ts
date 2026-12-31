import { Module } from '@nestjs/common';
import { PanelService } from './panel.service.js';
import { UserSearchService } from './user-search.service.js';

@Module({
  providers: [PanelService, UserSearchService],
  exports: [PanelService, UserSearchService],
})
export class OperationsModule {}
