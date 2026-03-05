import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GoogleService } from '../google/google.service';

@Injectable()
export class EventsService {
  constructor(
    private prisma: PrismaService,
    private googleService: GoogleService,
  ) {}

  async createEvent(
    orgId: string,
    userId: string,
    title: string,
    description: string,
    date: Date,
    time?: string,
  ) {
    const start = new Date(date);

    if (time) {
      const [hours, minutes] = time.split(':').map(Number);
      start.setHours(hours);
      start.setMinutes(minutes);
    } else {
      start.setHours(10, 0); // default time
    }

    const end = new Date(start);
    end.setHours(end.getHours() + 1);

    const googleEvent = await this.googleService.createCalendarEvent(
      orgId,
      title,
      description,
      start,
      end,
    );

    const event = await this.prisma.event.create({
      data: {
        orgId,
        createdById: userId,
        title,
        description,
        date,
        time: time ?? '10:00',
        isDefaultTime: !time,
        googleEventId: googleEvent.id,
      },
    });

    return event;
  }

  async updateEvent(
    orgId: string,
    eventId: string,
    title: string,
    description: string,
    date: Date,
    time: string,
  ) {
    const start = new Date(date);
    const [hours, minutes] = time.split(':').map(Number);

    start.setHours(hours);
    start.setMinutes(minutes);

    const end = new Date(start);
    end.setHours(end.getHours() + 1);

const event = await this.prisma.event.findFirst({
  where: {
    id: eventId,
    orgId: orgId,
  },
});

if (!event) {
  throw new Error("Event not found or access denied");
}
    if (!event) throw new Error('Event not found');
    
    if (!event.googleEventId) {
    throw new Error('Google event ID missing');
    }
    
    await this.googleService.updateCalendarEvent(
      orgId,
      event.googleEventId,
      title,
      description,
      start,
      end,
    );

    return this.prisma.event.update({
      where: { id: eventId },
      data: {
        title,
        description,
        date,
        time,
      },
    });
  }

  async deleteEvent(orgId: string, eventId: string) {
const event = await this.prisma.event.findFirst({
  where: {
    id: eventId,
    orgId: orgId,
  },
});

if (!event) {
  throw new Error("Event not found or access denied");
}

    if (!event) throw new Error('Event not found');

if (!event.googleEventId) {
  throw new Error('Google event ID missing');
}

await this.googleService.deleteCalendarEvent(
  orgId,
  event.googleEventId,
);

    await this.prisma.event.delete({
      where: { id: eventId },
    });

    return { success: true };
  }

  async getEvents(orgId: string) {
    return this.prisma.event.findMany({
      where: { orgId },
      orderBy: { date: 'asc' },
    });
  }
}