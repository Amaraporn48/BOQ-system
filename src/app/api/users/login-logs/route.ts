import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { isAdminRole } from '@/lib/roles';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' }, { status: 401 });
    }
    if (!isAdminRole(currentUser.role)) {
      return NextResponse.json({ error: 'เฉพาะ Admin เท่านั้นที่สามารถดูประวัติการเข้าใช้งานได้' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId')?.trim() || '';
    const limitParam = parseInt(searchParams.get('limit') || '200', 10);
    const take = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 500) : 200;

    const rawLogs = await prisma.auditLog.findMany({
      where: {
        action: 'LOGIN',
        ...(userId ? { userId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            email: true,
            role: true,
          },
        },
      },
    });

    const logs = rawLogs.map((log) => {
      let meta: {
        method?: 'email' | 'username';
        identifier?: string;
        device?: string;
        isMobile?: boolean;
        ip?: string;
      } = {};
      try {
        meta = JSON.parse(log.details || '{}');
      } catch {
        meta = {};
      }
      return {
        id: log.id,
        userId: log.userId,
        userName: log.user?.name || '-',
        username: log.user?.username || '-',
        email: log.user?.email || '',
        role: log.user?.role || 'staff',
        loginMethod: meta.method === 'email' ? 'email' : 'username',
        loginIdentifier: meta.identifier || log.user?.username || '-',
        device: meta.device || 'ไม่ระบุอุปกรณ์',
        isMobile: Boolean(meta.isMobile),
        ip: meta.ip || '-',
        createdAt: log.createdAt.toISOString(),
      };
    });

    return NextResponse.json({ logs });
  } catch (error) {
    console.error('Fetch login logs error:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการโหลดประวัติการเข้าใช้งาน' }, { status: 500 });
  }
}
