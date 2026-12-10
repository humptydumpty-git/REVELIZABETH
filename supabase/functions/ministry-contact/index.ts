// Contact-form endpoint for Rev. Dr. Elizabeth Ofosu Ministries.
//
// Deploy:  supabase functions deploy ministry-contact --no-verify-jwt --project-ref <ref>
// Secrets (all optional except the service role, which Supabase provides):
//   RESEND_API_KEY   – sends an email notification when a message arrives
//   CONTACT_TO_EMAIL – ministry address that receives notifications
//   CONTACT_FROM     – verified sender, e.g. "Ministry Website <website@yourdomain>"
//
// Every message is stored in the private ministry_messages table (read in the
// Editor Studio → Messages), so nothing is lost even before email is set up.

import { createClient } from 'npm:@supabase/supabase-js@2';

const ALLOWED_ORIGINS = [
  'https://reveliz.vercel.app',
  'https://revdrelizabethmin.vercel.app',
  'https://elizabeth-publishing-preview.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173'
];

function cors(origin: string | null) {
  const allowed = origin && (ALLOWED_ORIGINS.includes(origin) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin));
  return {
    'Access-Control-Allow-Origin': allowed ? origin! : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin'
  };
}

const json = (body: Record<string, unknown>, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(origin), 'Content-Type': 'application/json' }
  });

const clean = (value: unknown, max: number) =>
  String(value ?? '').replace(/\r\n/g, '\n').trim().slice(0, max);

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin');
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors(origin) });
  if (request.method !== 'POST') return json({ error: 'method-not-allowed' }, 405, origin);

  let payload: Record<string, unknown>;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'invalid-request' }, 400, origin);
  }

  // Honeypot: real visitors never fill the hidden "website" field.
  if (clean(payload.website, 200)) return json({ ok: true }, 200, origin);

  const name = clean(payload.name, 120);
  const email = clean(payload.email, 254);
  const subject = clean(payload.subject, 160);
  const message = clean(payload.message, 5000);

  if (name.length < 1 || message.length < 10) return json({ error: 'invalid-fields' }, 400, origin);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'invalid-email' }, 400, origin);

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } }
  );

  const { error } = await admin.from('ministry_messages').insert({ name, email, subject, message });
  if (error) {
    console.error('contact insert failed', error.message);
    return json({ error: 'store-failed' }, 500, origin);
  }

  const apiKey = Deno.env.get('RESEND_API_KEY');
  const to = Deno.env.get('CONTACT_TO_EMAIL');
  if (apiKey && to) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: Deno.env.get('CONTACT_FROM') || 'Ministry Website <onboarding@resend.dev>',
          to: [to],
          reply_to: email,
          subject: `Website message: ${subject || 'No subject'}`,
          text: `From: ${name} <${email}>\nSubject: ${subject || '(none)'}\n\n${message}\n\n—\nSent from the ministry website contact form.`
        })
      });
      if (!response.ok) console.error('email notification failed', response.status, await response.text());
    } catch (sendError) {
      console.error('email notification error', sendError);
    }
  }

  return json({ ok: true }, 200, origin);
});
