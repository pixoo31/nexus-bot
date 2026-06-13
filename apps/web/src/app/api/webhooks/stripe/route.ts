import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { prisma } from '@nexus/database';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' });

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature')!;
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.metadata?.userId) {
        await prisma.subscription.upsert({ where: { userId: session.metadata.userId }, create: { userId: session.metadata.userId, stripeCustomerId: session.customer as string, stripeSubId: session.subscription as string, plan: 'MONTHLY', status: 'ACTIVE', currentPeriodEnd: new Date(Date.now() + 30 * 86400000) }, update: { status: 'ACTIVE' } });
        await prisma.user.update({ where: { id: session.metadata.userId }, data: { premium: true, premiumTier: 1 } });
      }
      break;
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription;
      const subscription = await prisma.subscription.findFirst({ where: { stripeSubId: sub.id } });
      if (subscription) {
        await prisma.subscription.update({ where: { id: subscription.id }, data: { status: 'CANCELLED' } });
        await prisma.user.update({ where: { id: subscription.userId }, data: { premium: false, premiumTier: 0 } });
      }
      break;
    }
  }
  return NextResponse.json({ received: true });
}
