import { Injectable, OnModuleInit } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import * as nodemailer from 'nodemailer';

@Injectable()
export class SchedulerService implements OnModuleInit {
  constructor(private prisma: PrismaService) {}

  private transporter = nodemailer.createTransport({
    host: 'smtp.zoho.in',
    port: 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    authMethod: 'LOGIN',
    tls: {
      rejectUnauthorized: false,
    },
  });

  async onModuleInit() {
    console.log('SMTP INIT');

    try {
      await this.transporter.verify();
      console.log('SMTP server ready');
    } catch (err) {
      console.error('SMTP failed:', err);
    }
  }

  async sendWeeklySummary(orgId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      include: { notificationSetting: true },
    });

    if (!org) throw new Error('Organization not found');

    const settings = org.notificationSetting;

    if (!settings || !settings.weeklyEnabled) {
      console.log('Notifications disabled');
      return;
    }

    const now = new Date();

    const nextMonday = new Date(now);
    nextMonday.setDate(now.getDate() + ((8 - now.getDay()) % 7));

    const nextSunday = new Date(nextMonday);
    nextSunday.setDate(nextMonday.getDate() + 6);

    const events = await this.prisma.event.findMany({
      where: {
        orgId,
        date: {
          gte: nextMonday,
          lte: nextSunday,
        },
      },
      orderBy: { date: 'asc' },
    });

    if (!events.length) {
      console.log('No events for weekly email');
      return;
    }

    let body = `<h2>Upcoming Week Events</h2>`;

    for (const e of events) {
      body += `
      <p>
        <b>${e.title}</b><br/>
        ${e.description ?? ''}<br/>
        ${e.date.toDateString()} ${e.time}
      </p>
      `;
    }

    const info = await this.transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: [settings.email1, settings.email2],
      subject: `Weekly Schedule - ${org.name}`,
      html: body,
    });

    console.log('Email sent:', info.messageId);
  }

  // Production cron
  @Cron('0 8 * * 6')
  async weeklySummaryCron() {
    console.log('Running Saturday scheduler');

    const organizations = await this.prisma.organization.findMany();

    for (const org of organizations) {
      try {
        await this.sendWeeklySummary(org.id);
      } catch (err) {
        console.error('Scheduler failed for org', org.id, err);
      }
    }
  }
}