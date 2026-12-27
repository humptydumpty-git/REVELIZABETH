// book-store — paid-book checkout + Paystack verification for
// Rev. Dr. Elizabeth Ofosu Ministries.
//
// Deploy:  supabase functions deploy book-store --no-verify-jwt --project-ref <ref>
//
// Secrets (set with `supabase secrets set`):
//   PAYSTACK_SECRET_KEY  – from Paystack dashboard (also signs webhooks)
//   SITE_URL             – production site, e.g. https://reveliz.vercel.app
//                          (used for the Paystack callback URL)
//
// Routes (all POST):
//   { "action": "create-order", "book_id": "<uuid>", "email": "...", "name": "..." }
//       -> { ok, reference, authorization_url }  (redirect shopper to Paystack)
//   Paystack webhook (header x-paystack-signature present)
//       -> 200 ok  (marks the order paid + mints a download token)
//   { "action": "verify", "reference": "bk_..." }
//       -> { status: "paid", downloadUrl } | { status: "pending" } | { status: "not_found" }

import { createClient } from 'npm:@supabase/supabase-js@2';

const PAYSTACK_API = 'https://api.paystack.co';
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

function safeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hmacSha512Hex(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function newToken(): string {
  return [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function serviceClient() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false }
  });
}

// Mint a fresh single-use download token for an order (overwrites any prior one).
async function mintToken(admin: ReturnType<typeof serviceClient>, orderId: string): Promise<string> {
  const token = newToken();
  const hash = await sha256Hex(token);
  const expires = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(); // 72h
  await admin.from('ministry_book_orders')
    .update({ download_token_hash: hash, download_token_expires_at: expires })
    .eq('id', orderId);
  return token;
}

function downloadUrl(token: string): string {
  const base = (Deno.env.get('SUPABASE_URL') || '').replace(/[/]+$/, '');
  return `${base}/functions/v1/book-download?token=${token}`;
}

// Mark the order paid (if not already) and return a working download URL.
async function confirmAndMint(admin: ReturnType<typeof serviceClient>, reference: string) {
  const { data: order } = await admin
    .from('ministry_book_orders')
    .select('id, status, amount_kobo')
    .eq('reference', reference)
    .maybeSingle();
  if (!order) return { status: 'not_found' as const };

  if (order.status !== 'paid') {
    // Backup verification in case the webhook is delayed: ask Paystack directly.
    const key = Deno.env.get('PAYSTACK_SECRET_KEY')!;
    try {
      const r = await fetch(`${PAYSTACK_API}/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${key}` }
      });
      const j = await r.json();
      if (j?.status && j.data?.status === 'success') {
        await admin.from('ministry_book_orders')
          .update({ status: 'paid', paystack_transaction_id: String(j.data.id ?? ''), paid_at: new Date().toISOString() })
          .eq('id', order.id);
      } else {
        return { status: 'pending' as const };
      }
    } catch {
      return { status: 'pending' as const };
    }
  }
  const token = await mintToken(admin, order.id);
  return { status: 'paid' as const, downloadUrl: downloadUrl(token) };
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin');
  const paystackSig = request.headers.get('x-paystack-signature');

  // --- Paystack webhook ---
  if (paystackSig && request.method === 'POST') {
    const raw = await request.text();
    const key = Deno.env.get('PAYSTACK_SECRET_KEY');
    if (!key) return new Response('server misconfigured', { status: 500 });
    const expected = await hmacSha512Hex(raw, key);
    if (!safeCompare(expected, paystackSig)) return new Response('invalid signature', { status: 401 });

    let event: any = null;
    try { event = JSON.parse(raw); } catch { return new Response('ok', { status: 200 }); }

    if (event?.event === 'charge.success') {
      const d = event.data || {};
      const reference: string | undefined = d.reference;
      if (reference) {
        const admin = serviceClient();
        const { data: order } = await admin
          .from('ministry_book_orders')
          .select('id, status, amount_kobo')
          .eq('reference', reference)
          .maybeSingle();
        if (order && order.status !== 'paid') {
          // Guard against amount tampering: only confirm if Paystack's amount matches.
          const amountOk = d.amount == null || d.amount === order.amount_kobo;
          await admin.from('ministry_book_orders')
            .update({
              status: amountOk ? 'paid' : 'failed',
              paystack_transaction_id: String(d.id ?? ''),
              paid_at: new Date().toISOString()
            })
            .eq('id', order.id);
        }
        // Donations (dn_...) share this webhook; confirm them here too.
        if (!order && reference.startsWith('dn_')) {
          const { data: donation } = await admin
            .from('ministry_donations')
            .select('id, status, amount_kobo')
            .eq('reference', reference)
            .maybeSingle();
          if (donation && donation.status !== 'paid') {
            const amountOk = d.amount == null || d.amount === donation.amount_kobo;
            await admin.from('ministry_donations')
              .update({
                status: amountOk ? 'paid' : 'failed',
                paystack_transaction_id: String(d.id ?? ''),
                paid_at: new Date().toISOString()
              })
              .eq('id', donation.id);
          }
        }
      }
    }
    return new Response('ok', { status: 200 });
  }

  // --- Browser routes ---
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors(origin) });
  if (request.method !== 'POST') return json({ error: 'method-not-allowed' }, 405, origin);

  let payload: Record<string, unknown>;
  try { payload = await request.json(); } catch { return json({ error: 'invalid-request' }, 400, origin); }
  const action = String(payload.action || '');

  if (action === 'create-order') {
    const bookId = String(payload.book_id || '').trim();
    const email = String(payload.email || '').trim();
    const name = String(payload.name || '').trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bookId))
      return json({ error: 'invalid-book' }, 400, origin);
    if (!(email.includes('@') && email.includes('.') && email === email.trim() && !email.includes(' ')))
      return json({ error: 'invalid-email' }, 400, origin);

    const admin = serviceClient();
    const { data: book, error: bookError } = await admin
      .from('ministry_paid_books')
      .select('id, title, price_kobo, currency, is_active')
      .eq('id', bookId)
      .single();
    if (bookError || !book || !book.is_active) return json({ error: 'book-unavailable' }, 404, origin);

    // The reference is required (NOT NULL, unique), so generate the order id and
    // reference before inserting rather than inserting first and updating after.
    const orderId = crypto.randomUUID();
    const reference = `bk_${orderId}`;
    const { data: order, error: orderError } = await admin
      .from('ministry_book_orders')
      .insert({
        id: orderId,
        reference,
        book_id: book.id,
        payer_email: email,
        payer_name: name,
        amount_kobo: book.price_kobo,
        currency: book.currency,
        status: 'pending'
      })
      .select('id')
      .single();
    if (orderError || !order) {
      console.error('order insert failed', orderError);
      return json({ error: 'order-failed' }, 500, origin);
    }

    // Build the return URL from the caller's origin so it works on both the
    // preview and production domains; SITE_URL is only a fallback.
    const reqOrigin = request.headers.get('origin');
    const base = (reqOrigin && reqOrigin.toLowerCase().startsWith('https://'))
      ? reqOrigin.replace(/[/]+$/, '')
      : (Deno.env.get('SITE_URL') || 'https://reveliz.vercel.app').replace(/[/]+$/, '');
    const callback = `${base}/books.html?paid=${reference}`;
    const psRes = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('PAYSTACK_SECRET_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        amount: book.price_kobo,
        currency: book.currency,
        reference,
        callback_url: callback,
        metadata: {
          book_id: book.id,
          book_title: book.title,
          custom_fields: [{ display_name: 'Ministry', variable_name: 'ministry', value: 'Rev. Dr. Elizabeth Ofosu Ministries' }]
        }
      })
    });
    const ps = await psRes.json();
    if (!psRes.ok || !ps.status || !ps.data?.authorization_url) {
      console.error('paystack init failed', ps);
      return json({ error: 'payment-init-failed' }, 502, origin);
    }
    return json({ ok: true, reference, authorization_url: ps.data.authorization_url }, 200, origin);
  }

  if (action === 'verify') {
    const reference = String(payload.reference || '').trim();
    if (!reference) return json({ error: 'missing-reference' }, 400, origin);
    const admin = serviceClient();
    const result = await confirmAndMint(admin, reference);
    return json(result, 200, origin);
  }

  return json({ error: 'unknown-action' }, 400, origin);
});
