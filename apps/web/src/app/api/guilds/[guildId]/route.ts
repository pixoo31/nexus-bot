import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@nexus/database';

async function checkAccess(guildId: string, session: any) {
  if (!session) return false;
  // In production validate user is admin of this guild via Discord API
  return true;
}

export async function GET(req: NextRequest, { params }: { params: { guildId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || !(await checkAccess(params.guildId, session))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const guild = await prisma.guild.findUnique({
    where: { id: params.guildId },
    include: {
      config: true,
      moderationConfig: true,
      welcomeConfig: true,
      logConfig: true,
      _count: { select: { members: true, cases: true, tickets: true, giveaways: true } },
    },
  });
  if (!guild) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(guild);
}

export async function PATCH(req: NextRequest, { params }: { params: { guildId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || !(await checkAccess(params.guildId, session))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await req.json();
  const allowed: Record<string, any> = {};
  if (body.language && ['en','ar','fr'].includes(body.language)) allowed.language = body.language;
  if (body.prefix && typeof body.prefix === 'string' && body.prefix.length <= 5) allowed.prefix = body.prefix;
  const guild = await prisma.guild.update({ where: { id: params.guildId }, data: allowed });
  return NextResponse.json(guild);
}
