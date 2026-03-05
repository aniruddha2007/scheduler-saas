import { Controller, Post, Req, UseGuards } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { AuthGuard } from '@nestjs/passport';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('scheduler')
export class SchedulerController {
  constructor(private scheduler: SchedulerService) {}

  @UseGuards(AuthGuard('jwt'))
  @Post('send-now')
  async sendNow(@Req() req: any) {
    const orgId = req.user.orgId;

    await this.scheduler.sendWeeklySummary(orgId);

    return { message: 'Email sent successfully' };
  }
}