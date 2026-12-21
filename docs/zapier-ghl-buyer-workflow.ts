import { defineDurable } from '@zapier/zapier-durable';
import { createZapierSdk } from '@zapier/zapier-sdk';
import { z } from 'zod';

const sdk = createZapierSdk();

const MAILERLITE_APP_KEY = 'MailerLiteV2CLIAPI';
const MAILERLITE_CONNECTION = 'mailerlite_btd';

const HIRES_GROUP = '206650260356859120'; // BTD Buyers - First 5 AI Hires
const OPS_GROUP = '206674511957853557'; // BTD Buyers - AI Operations Manager

// Charge amounts in cents. GoHighLevel's order form charges the $97 pack alone,
// or with the $19 order bump in the same charge ($116). The one-click upsell is a
// separate $197 charge.
function groupForAmount(cents: number): string | null {
  if (cents === 9700 || cents === 11600) return HIRES_GROUP;
  if (cents === 19700) return OPS_GROUP;
  return null;
}

const InputSchema = z
  .object({
    id: z.string().nullable().optional(),
    amount: z.unknown().nullable().optional(),
    status: z.string().nullable().optional(),
    paid: z.unknown().nullable().optional(),
    refunded: z.unknown().nullable().optional(),
    receipt_email: z.string().nullable().optional(),
    billing_details: z
      .object({ email: z.string().nullable().optional(), name: z.string().nullable().optional() })
      .loose()
      .nullable()
      .optional(),
    billing_details__email: z.string().nullable().optional(),
    customer: z.unknown().nullable().optional(),
    customer__email: z.string().nullable().optional(),
  })
  .loose();

export default defineDurable({
  name: 'btd-ghl-buyer-to-mailerlite',
  inputSchema: InputSchema,
  run: async (ctx, rawInput) => {
    const input = InputSchema.parse(rawInput ?? {});

    const status = (input.status ?? '').toLowerCase();
    const paid = input.paid === true || input.paid === 'true' || status === 'succeeded';
    if (!paid) {
      return { skipped: true, reason: 'charge-not-succeeded', charge: input.id ?? null };
    }
    if (input.refunded === true || input.refunded === 'true') {
      return { skipped: true, reason: 'charge-refunded', charge: input.id ?? null };
    }

    const cents = Number(input.amount ?? NaN);
    const groupId = Number.isFinite(cents) ? groupForAmount(cents) : null;
    if (!groupId) {
      return { skipped: true, reason: 'not-a-btd-amount', amount: input.amount ?? null };
    }

    const cust = input.customer;
    const custEmail =
      input.customer__email ??
      (cust && typeof cust === 'object' ? ((cust as { email?: string | null }).email ?? null) : null);
    const email = (
      input.billing_details?.email ??
      input.billing_details__email ??
      input.receipt_email ??
      custEmail ??
      ''
    ).trim();
    if (!email) {
      return { skipped: true, reason: 'no-buyer-email', charge: input.id ?? null };
    }

    const subscriber = await ctx.step('add-buyer-to-mailerlite', async () =>
      sdk.runAction({
        appKey: MAILERLITE_APP_KEY,
        actionType: 'write',
        actionKey: 'create_update_subscriber',
        connection: MAILERLITE_CONNECTION,
        inputs: { email, group_id: [groupId], resubscribe: false },
      }),
    );

    return { added: true, email, group_id: groupId, subscriber_id: subscriber.data[0]?.id ?? null };
  },
});

