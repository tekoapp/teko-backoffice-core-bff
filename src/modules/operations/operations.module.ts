import { Module } from '@nestjs/common';
import { PanelService } from './panel.service.js';
import { UserSearchService } from './user-search.service.js';
import { ProfessionalSearchService } from './professional-search.service.js';

@Module({
  providers: [PanelService, UserSearchService, ProfessionalSearchService],
  exports: [PanelService, UserSearchService, ProfessionalSearchService],
})
export class OperationsModule {}
