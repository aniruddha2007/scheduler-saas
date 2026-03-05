import { Injectable } from '@nestjs/common';
import { google } from 'googleapis';
import { PrismaService } from '../prisma/prisma.service';
import { decrypt } from '../common/encryption';

@Injectable()
export class GoogleService {
  constructor(private prisma: PrismaService) {}

  private getOAuthClient(refreshToken: string) {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI,
    );

    oauth2Client.setCredentials({
      refresh_token: decrypt(refreshToken),
    });

    return oauth2Client;
  }

  async createCalendarEvent(
    orgId: string,
    title: string,
    description: string,
    start: Date,
    end: Date,
  ) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
    });

    if (!org) throw new Error('Organization not found');

    if (!org.googleRefreshToken) {
  throw new Error("Google account not connected");
}

const auth = this.getOAuthClient(org.googleRefreshToken);

    const calendar = google.calendar({
      version: 'v3',
      auth,
    });

    const event = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: {
        summary: title,
        description,
        start: {
          dateTime: start.toISOString(),
          timeZone: 'Asia/Kolkata',
        },
        end: {
          dateTime: end.toISOString(),
          timeZone: 'Asia/Kolkata',
        },
      },
    });

    return event.data;
  }

  async updateCalendarEvent(
    orgId: string,
    eventId: string,
    title: string,
    description: string,
    start: Date,
    end: Date,
  ) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
    });

    if (!org) throw new Error('Organization not found');

    if (!org.googleRefreshToken) {
  throw new Error("Google account not connected");
}

const auth = this.getOAuthClient(org.googleRefreshToken);

    const calendar = google.calendar({
      version: 'v3',
      auth,
    });

    const event = await calendar.events.update({
      calendarId: 'primary',
      eventId,
      requestBody: {
        summary: title,
        description,
        start: {
          dateTime: start.toISOString(),
          timeZone: 'Asia/Kolkata',
        },
        end: {
          dateTime: end.toISOString(),
          timeZone: 'Asia/Kolkata',
        },
      },
    });

    return event.data;
  }

  async deleteCalendarEvent(orgId: string, eventId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
    });

    if (!org) throw new Error('Organization not found');

    if (!org.googleRefreshToken) {
  throw new Error("Google account not connected");
}

const auth = this.getOAuthClient(org.googleRefreshToken);

    const calendar = google.calendar({
      version: 'v3',
      auth,
    });

    await calendar.events.delete({
      calendarId: 'primary',
      eventId,
    });

    return { success: true };
  }
}