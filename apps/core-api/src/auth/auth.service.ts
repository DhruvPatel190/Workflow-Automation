import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

@Injectable()
export class AuthService {
  constructor(private jwtService: JwtService) {}

  async validateUser(email: string, pass: string): Promise<any> {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user && await bcrypt.compare(pass, user.password_hash)) {
      const { password_hash, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: any) {
    const payload = { email: user.email, sub: user.id };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async register(email: string, pass: string) {
    const password_hash = await bcrypt.hash(pass, 10);
    const user = await prisma.user.create({
      data: {
        email,
        password_hash,
        workspaces: {
          create: {
            role: 'OWNER',
            workspace: {
              create: {
                name: 'My Workspace'
              }
            }
          }
        }
      },
    });
    const { password_hash: _, ...result } = user;
    return result;
  }
}
