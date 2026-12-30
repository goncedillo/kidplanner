import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ChildrenController } from './children.controller';
import { generateChildCode } from './child-code';
import { ChildrenRepository } from './children.repository';
import { CHILD_CODE_GENERATOR, ChildrenService } from './children.service';

@Module({
  imports: [AuthModule],
  controllers: [ChildrenController],
  providers: [
    ChildrenRepository,
    ChildrenService,
    { provide: CHILD_CODE_GENERATOR, useValue: generateChildCode },
  ],
})
export class ChildrenModule {}
