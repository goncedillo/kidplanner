import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GroupsController } from './groups.controller';
import { GroupsRepository } from './groups.repository';
import {
  generateGroupCode,
  GROUP_CODE_GENERATOR,
  GroupsService,
} from './groups.service';

@Module({
  imports: [AuthModule],
  controllers: [GroupsController],
  providers: [
    GroupsRepository,
    GroupsService,
    { provide: GROUP_CODE_GENERATOR, useValue: generateGroupCode },
  ],
})
export class GroupsModule {}
