import { Controller, Get, Query, Res } from '@nestjs/common';
import { google } from 'googleapis';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { encrypt } from '../common/encryption';
import type { Response } from 'express';

@Controller('auth/google')
export class GoogleController {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  @Get()
  async connect() {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI,
    );

    const url = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: [
        'https://www.googleapis.com/auth/calendar',
        'openid',
        'email',
        'profile',
      ],
    });

    return { url };
  }

  @Get('callback')
  async callback(@Query('code') code: string, @Res() res: Response) {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI,
    );

    const { tokens } = await oauth2Client.getToken(code);

    if (!tokens.id_token) {
      throw new Error('No id_token returned from Google.');
    }

    const ticket = await oauth2Client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload || !payload.email || !payload.name) {
      throw new Error('Failed to retrieve user identity from Google.');
    }

    let user = await this.prisma.user.findUnique({
      where: { email: payload.email },
    });

    let organization;

    if (!user) {

      if (!tokens.refresh_token) {
        throw new Error(
          'No refresh token received. Remove app access from Google and retry.',
        );
      }

      const encryptedRefreshToken = encrypt(tokens.refresh_token);

      organization = await this.prisma.organization.create({
        data: {
          name: `${payload.email}'s Team`,
          googleRefreshToken: encryptedRefreshToken,
        },
      });

      user = await this.prisma.user.create({
        data: {
          name: payload.name,
          email: payload.email,
          password: "GOOGLE_AUTH",
          role: "admin",
          orgId: organization.id,
        },
      });

    } else {

      organization = await this.prisma.organization.findUnique({
        where: { id: user.orgId },
      });

      if (tokens.refresh_token) {
        await this.prisma.organization.update({
          where: { id: user.orgId },
          data: {
            googleRefreshToken: encrypt(tokens.refresh_token),
          },
        });
      }
    }

    const jwt = this.jwtService.sign({
      userId: user.id,
      orgId: user.orgId,
      role: user.role,
    });

    return res.redirect(
      `http://localhost:3001/auth?token=${jwt}`,
    );
  }
}