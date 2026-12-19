import { Body, Controller, Get, Post, Req, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { googleAuthSchema } from '../common/schemas.js';

const SESSION_DAYS = 7;

type GoogleTokenResponse = {
  access_token?: string;
  id_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
};

type GoogleUserInfo = {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  given_name?: string;
};

function makeToken() {
  return randomBytes(32).toString('hex');
}

function expiryDate() {
  const d = new Date();
  d.setDate(d.getDate() + SESSION_DAYS);
  return d;
}

async function exchangeCode(code: string, redirectUri: string): Promise<GoogleTokenResponse> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new UnauthorizedException('Google OAuth belum dikonfigurasi di server');
  }
  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = (await res.json()) as GoogleTokenResponse;
  if (!res.ok || data.error) {
    throw new UnauthorizedException(data.error_description || data.error || 'Gagal verifikasi Google');
  }
  return data;
}

async function fetchGoogleUser(accessToken: string): Promise<GoogleUserInfo> {
  const res = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = (await res.json()) as GoogleUserInfo & { error?: string; error_description?: string };
  if (!res.ok || !data.email) {
    throw new UnauthorizedException((data as any).error_description || 'Gagal mengambil profil Google');
  }
  return data;
}

@Controller('auth')
export class AuthController {
  constructor(private prisma: PrismaService) {}

  @Post('google')
  async google(@Body() body: any) {
    const parsed = googleAuthSchema.safeParse(body);
    if (!parsed.success) throw new UnauthorizedException('Payload tidak valid');
    const { code, redirectUri } = parsed.data as { code: string; redirectUri: string };

    const tokens = await exchangeCode(code, redirectUri);
    if (!tokens.access_token) throw new UnauthorizedException('Token Google tidak valid');
    const profile = await fetchGoogleUser(tokens.access_token);

    const email = profile.email!;
    const name = profile.name || profile.given_name || email.split('@')[0];
    const picture = profile.picture || null;
    const googleId = profile.sub || null;

    const user = await this.prisma.user.upsert({
      where: { email },
      update: { name, picture, googleId: googleId ?? undefined },
      create: { email, name, picture, googleId: googleId ?? undefined, role: 'admin' },
    });

    const token = makeToken();
    await this.prisma.session.create({
      data: { token, userId: user.id, expiresAt: expiryDate() },
    });

    return { token, user: { id: user.id, email: user.email, name: user.name, picture: user.picture, role: user.role } };
  }

  @Get('me')
  async me(@Req() req: any) {
    const user = req.user;
    if (!user?.id) throw new UnauthorizedException('Unauthorized');
    return { user: { id: user.id, email: user.email, name: user.name, picture: user.picture, role: user.role } };
  }

  @Post('logout')
  async logout(@Req() req: any) {
    const token = req.sessionToken;
    if (token) {
      await this.prisma.session.deleteMany({ where: { token } });
    }
    return { ok: true };
  }
}
