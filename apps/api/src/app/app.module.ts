import { Module } from '@nestjs/common';
import { HealthController } from '../health/health.controller';
import { AuthModule } from '../modules/auth/auth.module';
import { GroupsModule } from '../modules/groups/groups.module';
import { ChildrenModule } from '../modules/children/children.module';
import { TasksModule } from '../modules/tasks/tasks.module';
import { PeriodsModule } from '../modules/periods/periods.module';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    GroupsModule,
    ChildrenModule,
    TasksModule,
    PeriodsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
