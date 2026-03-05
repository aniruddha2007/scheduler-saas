import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { AuthGuard } from '@nestjs/passport';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('settings')
export class SettingsController {
  constructor(private settings: SettingsService) {}

  @UseGuards(AuthGuard('jwt'))
  @Post('email')
  async saveEmailSettings(@Req() req: any, @Body() body: any) {
    const orgId = req.user.orgId;

    return this.settings.saveEmailSettings(
      orgId,
      body.email1,
      body.email2,
      body.weeklyEnabled,
    );
  }
}