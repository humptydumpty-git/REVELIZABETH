// give — donations for Rev. Dr. Elizabeth Ofosu Ministries.
// The donor chooses the amount (GHS). The server validates it, records a pending
// donation, opens Paystack checkout, and confirms payment before showing thanks.
//
// Deploy:  supabase functions deploy give --no-verify-jwt --project-ref <ref>
// Secrets: PAYSTACK_SECRET_KEY, SITE_URL (fallback callback domain)
//
// Routes (POST JSON):
//   { "action": "create", "amount": 50, "email": "...", "name": "..." }
//       -> { ok, reference, authorization_url }
//   { "action": "verify", "reference": "dn_..." }
//       -> { status: "paid" | "pending" | "failed" | "not_found", amount, name }
// Paystack webhooks are handled by the book-store function (same account, same secret).

import { createClient } from 'npm:@supabase/supabase-js@2';

const PAYSTACK_API = 'https://api.paystack.co';
const MIN_PESEWAS = 100;          // GHS 1.00
const MAX_PESEWAS = 10000000;     // GHS 100,000.00
const MINISTRY_NAME = 'Rev. Dr. Elizabeth Ofosu Ministries';
const ALLOWED_ORIGINS = [
  'https://reveliz.vercel.app',
  'https://revdrelizabethmin.vercel.app',
  'https://elizabeth-publishing-preview.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173'
];

function cors(origin: string | null) {
  const allowed = origin && (ALLOWED_ORIGINS.includes(origin) || origin.endsWith('.vercel.app'));
  return {
    'Access-Control-Allow-Origin': allowed ? origin! : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin'
  };
}

const json = (body: Record<string, unknown>, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), 'Content-Type': 'application/json' } });

function serviceClient() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false }
  });
}

function siteBase(origin: string | null): string {
  if (origin && origin.toLowerCase().startsWith('https://')) return origin.replace(/[/]+$/, '');
  return (Deno.env.get('SITE_URL') || 'https://reveliz.vercel.app').replace(/[/]+$/, '');
}

// Ask Paystack directly whether a donation was paid; record the result.
async function confirmDonation(admin: ReturnType<typeof serviceClient>, donation: { id: string; status: string; amount_kobo: number; reference: string }) {
  if (donation.status === 'paid') return 'paid';
  try {
    const r = await fetch(`${PAYSTACK_API}/transaction/verify/${encodeURIComponent(donation.reference)}`, {
      headers: { Authorization: `Bearer ${Deno.env.get('PAYSTACK_SECRET_KEY')}` }
    });
    const j = await r.json();
    if (j?.status && j.data?.status === 'success') {
      const amountOk = j.data.amount === donation.amount_kobo;
      await admin.from('ministry_donations').update({
        status: amountOk ? 'paid' : 'failed',
        paystack_transaction_id: String(j.data.id ?? ''),
        paid_at: new Date().toISOString()
      }).eq('id', donation.id);
      return amountOk ? 'paid' : 'failed';
    }
    return j?.data?.status === 'failed' || j?.data?.status === 'abandoned' ? 'failed' : 'pending';
  } catch {
    return 'pending';
  }
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin');
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors(origin) });
  if (request.method !== 'POST') return json({ error: 'method-not-allowed' }, 405, origin);

  let payload: Record<string, unknown>;
  try { payload = await request.json(); } catch { return json({ error: 'invalid-request' }, 400, origin); }
  const action = String(payload.action || '');

  if (action === 'create') {
    const amount = Number(payload.amount);
    if (!Number.isFinite(amount)) return json({ error: 'invalid-amount' }, 400, origin);
    const amountKobo = Math.round(amount * 100);
    if (amountKobo < MIN_PESEWAS || amountKobo > MAX_PESEWAS) return json({ error: 'amount-out-of-range' }, 400, origin);

    const email = String(payload.email || '').trim();
    const name = String(payload.name || '').trim().slice(0, 120);
    if (!(email.includes('@') && email.includes('.') && !email.includes(' ') && email.length <= 254))
      return json({ error: 'invalid-email' }, 400, origin);

    const admin = serviceClient();
    const id = crypto.randomUUID();
    const reference = `dn_${id}`;
    const { error: insertError } = await admin.from('ministry_donations').insert({
      id, reference, donor_name: name, donor_email: email, amount_kobo: amountKobo, currency: 'GHS', status: 'pending'
    });
    if (insertError) {
      console.error('donation insert failed', insertError);
      return json({ error: 'order-failed' }, 500, origin);
    }

    const psRes = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('PAYSTACK_SECRET_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        amount: amountKobo,
        currency: 'GHS',
        reference,
        callback_url: `${siteBase(origin)}/giving.html?gift=${reference}`,
        metadata: {
          purpose: 'donation',
          donor_name: name,
          custom_fields: [{ display_name: 'Ministry', variable_name: 'ministry', value: MINISTRY_NAME }]
        }
      })
    });
    const ps = await psRes.json();
    if (!psRes.ok || !ps.status || !ps.data?.authorization_url) {
      console.error('paystack init failed', ps);
      await admin.from('ministry_donations').update({ status: 'failed' }).eq('id', id);
      return json({ error: 'payment-init-failed' }, 502, origin);
    }
    return json({ ok: true, reference, authorization_url: ps.data.authorization_url }, 200, origin);
  }

  if (action === 'verify') {
    const reference = String(payload.reference || '').trim();
    if (!/^dn_[0-9a-f-]{36}$/i.test(reference)) return json({ status: 'not_found' }, 200, origin);
    const admin = serviceClient();
    const { data: donation } = await admin
      .from('ministry_donations')
      .select('id, reference, status, amount_kobo, donor_name')
      .eq('reference', reference)
      .maybeSingle();
    if (!donation) return json({ status: 'not_found' }, 200, origin);
    const status = await confirmDonation(admin, donation);
    return json({ status, amount: donation.amount_kobo / 100, name: donation.donor_name }, 200, origin);
  }

  return json({ error: 'unknown-action' }, 400, origin);
});
