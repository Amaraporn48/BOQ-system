import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { comparePassword, createSessionToken, COOKIE_NAME, encryptPassword } from '@/lib/auth';

function parseUserAgentDevice(ua: string): { device: string; isMobile: boolean } {
  const s = ua || '';
  const isMobile = /iPhone|Android.*Mobile|Windows Phone|Mobile/i.test(s);
  const isTablet = /iPad|Tablet/i.test(s);

  let browser = 'Browser';
  if (/Edg\//i.test(s)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(s)) browser = 'Opera';
  else if (/Chrome\//i.test(s) && !/Edg\//i.test(s)) browser = 'Chrome';
  else if (/Firefox\//i.test(s)) browser = 'Firefox';
  else if (/Safari\//i.test(s) && !/Chrome\//i.test(s)) browser = 'Safari';

  let os = 'ไม่ระบุอุปกรณ์';
  if (/iPhone/i.test(s)) os = 'iPhone';
  else if (/iPad/i.test(s)) os = 'iPad';
  else if (/Android/i.test(s)) os = 'Android';
  else if (/Mac OS X|Macintosh/i.test(s)) os = 'macOS';
  else if (/Windows/i.test(s)) os = 'Windows';
  else if (/Linux/i.test(s)) os = 'Linux';

  return {
    device: `${browser} บน ${os}`,
    isMobile: isMobile || isTablet,
  };
}

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '-';
}

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();
    const rawIdentifier = String(username || '').trim();

    if (!rawIdentifier || !password) {
      return NextResponse.json({ error: 'กรุณากรอกอีเมลหรือชื่อผู้ใช้งาน และรหัสผ่าน' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: rawIdentifier, mode: 'insensitive' } },
          { email: { equals: rawIdentifier, mode: 'insensitive' } },
        ],
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: 'อีเมล/ชื่อผู้ใช้ หรือรหัสผ่านไม่ถูกต้อง หรือบัญชีถูกระงับ' },
        { status: 401 }
      );
    }

    const isValid = await comparePassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: 'อีเมล/ชื่อผู้ใช้ หรือรหัสผ่านไม่ถูกต้อง หรือบัญชีถูกระงับ' },
        { status: 401 }
      );
    }

    // Backfill encrypted password for legacy accounts upon successful login
    if (!user.passwordEncrypted) {
      try {
        await prisma.user.update({
          where: { id: user.id },
          data: { passwordEncrypted: encryptPassword(password) },
        });
      } catch (err) {
        console.warn('Backfill passwordEncrypted failed:', err);
      }
    }

    // Record login history in AuditLog
    try {
      const ua = request.headers.get('user-agent') || '';
      const { device, isMobile } = parseUserAgentDevice(ua);
      const ip = extractClientIp(request);
      const loginMethod = rawIdentifier.includes('@') ? 'email' : 'username';
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'LOGIN',
          details: JSON.stringify({
            method: loginMethod,
            identifier: rawIdentifier,
            device,
            isMobile,
            ip,
          }),
        },
      });
    } catch (logErr) {
      console.warn('Failed to record login audit log:', logErr);
    }

    const token = await createSessionToken({
      userId: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      email: user.email,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        email: user.email,
      },
    });

    response.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดภายในระบบ' }, { status: 500 });
  }
}
