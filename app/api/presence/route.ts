import { NextResponse } from 'next/server';
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
});

const PRESENCE_KEY = 'presence:online';
const TIMEOUT_SECONDS = 30;

export async function POST(request: Request) {
  try {
    const { sessionId } = await request.json();

    if (!sessionId || typeof sessionId !== 'string') {
      return NextResponse.json({ error: 'Invalid sessionId' }, { status: 400 });
    }

    const now = Math.floor(Date.now() / 1000);
    const threshold = now - TIMEOUT_SECONDS;

    // Update this session's score to the current time
    await redis.zadd(PRESENCE_KEY, { score: now, member: sessionId });

    // Remove any sessions older than the threshold
    await redis.zremrangebyscore(PRESENCE_KEY, '-inf', threshold);

    // Get the total count of active sessions
    const count = await redis.zcard(PRESENCE_KEY);

    return NextResponse.json({ count });
  } catch (error) {
    console.error('Redis POST error:', error);
    return NextResponse.json({ count: 0 }, { status: 500 });
  }
}

export async function GET() {
  try {
    const now = Math.floor(Date.now() / 1000);
    const threshold = now - TIMEOUT_SECONDS;

    // Remove any sessions older than the threshold
    await redis.zremrangebyscore(PRESENCE_KEY, '-inf', threshold);

    // Get the total count of active sessions
    const count = await redis.zcard(PRESENCE_KEY);

    return NextResponse.json({ count });
  } catch (error) {
    console.error('Redis GET error:', error);
    return NextResponse.json({ count: 0 }, { status: 500 });
  }
}
