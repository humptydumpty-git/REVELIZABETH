// book-download — serves a paid book ONLY after a verified, unexpired,
// under-limit download token is presented. PDFs are watermarked with the
// buyer's email so any leaked copy is traceable. EPUBs are served as-is.
//
// Deploy:  supabase functions deploy book-download --no-verify-jwt --project-ref <ref>
//
// Invoked directly (no CORS needed): GET /functions/v1/book-download?token=...

import { createClient } from 'npm:@supabase/supabase-js@2';

function serviceClient() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false }
  });
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Overlay a faint, diagonal watermark (email • order • date) on every page.
// pdf-lib is imported lazily so the function still serves the file even if the
// CDN is momentarily unreachable — watermarking just degrades in that case.
async function watermarkPdf(bytes: Uint8Array, text: string): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb, degrees } = await import('https://esm.sh/pdf-lib@1.17.1');
  const pdf = await PDFDocument.load(bytes);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = pdf.getPages();
  for (const page of pages) {
    const { width, height } = page.getSize();
    const size = Math.max(9, Math.min(width, height) / 30);
    const tw = font.widthOfTextAtSize(text, size);
    page.drawText(text, {
      x: Math.max(8, (width - tw) / 2),
      y: height / 2,
      size,
      font,
      color: rgb(0.45, 0.45, 0.45),
      opacity: 0.16,
      rotate: degrees(-28)
    });
  }
  return await pdf.save();
}

function forbidden(message: string) {
  return new Response(message, {
    status: 403,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

Deno.serve(async (request: Request) => {
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });

  const token = new URL(request.url).searchParams.get('token');
  if (!token) return new Response('Missing token', { status: 400 });

  const admin = serviceClient();
  const hash = await sha256Hex(token);

  const { data: order, error } = await admin
    .from('ministry_book_orders')
    .select('id, book_id, status, download_token_hash, download_token_expires_at, download_count, max_downloads, payer_email, reference, paid_at')
    .eq('download_token_hash', hash)
    .maybeSingle();
  if (error) return new Response('Lookup error', { status: 500 });
  if (!order || order.status !== 'paid' || !order.download_token_expires_at ||
      new Date(order.download_token_expires_at) <= new Date() || order.download_count >= order.max_downloads) {
    return forbidden('This download link is invalid, used up, or has expired. Please complete your purchase again or contact the ministry.');
  }

  const { data: book } = await admin.from('ministry_paid_books').select('file_path, title').eq('id', order.book_id).maybeSingle();
  if (!book) return new Response('Book not found', { status: 404 });

  const isPdf = book.file_path.toLowerCase().endsWith('.pdf');
  const dl = await admin.storage.from('ministry-paid-books').download(book.file_path);
  if (dl.error || !dl.data) return new Response('File unavailable', { status: 404 });

  let bytes = new Uint8Array(await dl.data.arrayBuffer());
  let contentType = isPdf ? 'application/pdf' : 'application/epub+zip';

  if (isPdf) {
    try {
      const stamp = `${order.payer_email}  •  Order ${order.reference}  •  Paid ${
        new Date(order.paid_at || Date.now()).toISOString().slice(0, 10)
      }`;
      bytes = await watermarkPdf(bytes, stamp);
    } catch (e) {
      console.error('watermark failed; serving original', e);
    }
  }

  // Record the download (audit) and burn the token once the allowance is spent.
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0]?.trim() || '';
  const ua = request.headers.get('user-agent') || '';
  const newCount = order.download_count + 1;
  const burn = newCount >= order.max_downloads;
  await admin.from('ministry_book_orders').update({
    download_count: newCount,
    ...(burn ? { download_token_hash: null, download_token_expires_at: new Date(0).toISOString() } : {})
  }).eq('id', order.id);
  await admin.from('ministry_book_downloads').insert({
    order_id: order.id, book_id: order.book_id, ip, user_agent: ua, bytes: bytes.length
  });

  const safeName = (book.title || 'book').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'book';
  return new Response(bytes, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${safeName}.${isPdf ? 'pdf' : 'epub'}"`,
      'Content-Length': String(bytes.length),
      'Cache-Control': 'no-store, no-cache, must-revalidate, private'
    }
  });
});
