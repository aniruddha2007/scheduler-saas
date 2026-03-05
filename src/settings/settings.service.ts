import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async saveEmailSettings(
    orgId: string,
    email1: string,
    email2: string,
    weeklyEnabled: boolean,
  ) {
    const existing = await this.prisma.notificationSetting.findFirst({
      where: { orgId },
    });

    if (existing) {
      return this.prisma.notificationSetting.update({
        where: { id: existing.id },
        data: {
          email1,
          email2,
          weeklyEnabled,
        },
      });
    }

    return this.prisma.notificationSetting.create({
      data: {
        orgId,
        email1,
        email2,
        weeklyEnabled,
      },
    });
  }
}