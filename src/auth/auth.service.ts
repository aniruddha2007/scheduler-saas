import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcrypt'

@Injectable()
export class AuthService {

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(name: string, email: string, password: string) {

    const hash = await bcrypt.hash(password, 10)

    const organization = await this.prisma.organization.create({
      data: {
        name: `${email}'s Team`,
      },
    })

    const user = await this.prisma.user.create({
      data: {
        name,
        email,
        password: hash,
        role: "admin",
        orgId: organization.id,
      },
    })

    return this.signToken(user.id, user.orgId)
  }

  async login(email: string, password: string) {

    const user = await this.prisma.user.findUnique({
      where: { email },
    })

    if (!user) throw new Error("Invalid credentials")

    const valid = await bcrypt.compare(password, user.password)

    if (!valid) throw new Error("Invalid credentials")

    return this.signToken(user.id, user.orgId)
  }

  private signToken(userId: string, orgId: string) {

    const token = this.jwt.sign({
      userId,
      orgId,
    })

    return { access_token: token }
  }
}