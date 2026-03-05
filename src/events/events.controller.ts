import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { EventsService } from './events.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('events')
export class EventsController {
  constructor(private eventsService: EventsService) {}

  @Post()
  create(@Req() req, @Body() body) {
    return this.eventsService.createEvent(
      req.user.orgId,
      req.user.userId,
      body.title,
      body.description,
      new Date(body.date),
      body.time,
    );
  }

  @Patch(':id')
  update(@Req() req, @Param('id') id: string, @Body() body) {
    return this.eventsService.updateEvent(
      req.user.orgId,
      id,
      body.title,
      body.description,
      new Date(body.date),
      body.time,
    );
  }

  @Delete(':id')
  delete(@Req() req, @Param('id') id: string) {
    return this.eventsService.deleteEvent(req.user.orgId, id);
  }

  @Get()
  list(@Req() req) {
    const orgId = req.user.orgId;
    return this.eventsService.getEvents(orgId);
  }
}