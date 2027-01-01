import { Module } from '@nestjs/common';
import { PanelService } from './panel.service.js';
import { UserSearchService } from './user-search.service.js';
import { ProfessionalSearchService } from './professional-search.service.js';
import { UserMfaService } from './user-mfa.service.js';

@Module({
  providers: [PanelService, UserSearchService, ProfessionalSearchService, UserMfaService],
  exports: [PanelService, UserSearchService, ProfessionalSearchService, UserMfaService],
})
export class OperationsModule {}
