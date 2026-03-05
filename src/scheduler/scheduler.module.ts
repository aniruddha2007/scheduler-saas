import { Module } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { PrismaModule } from '../prisma/prisma.module';
import { SchedulerController } from './scheduler.controller';

@Module({
  imports: [PrismaModule],
  providers: [SchedulerService],
  controllers: [SchedulerController],
})
export class SchedulerModule {}