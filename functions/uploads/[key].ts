import type { PagesContext } from '../cf-types';

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const rawKey = context.params.key;
  const key = Array.isArray(rawKey) ? rawKey.join('/') : String(rawKey || '');
  if (!key || key.includes('..') || !/^[a-zA-Z0-9._-]+$/.test(key)) {
    return new Response('Not found', { status: 404 });
  }

  // 1. Check R2 bucket if configured
  if (context.env.UPLOADS) {
    const obj = await context.env.UPLOADS.get(key);
    if (obj) {
      const headers = new Headers();
      headers.set('Content-Type', obj.httpMetadata?.contentType || 'application/octet-stream');
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      if (key.endsWith('.svg')) {
        headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
      }
      return new Response(obj.body, { headers });
    }
  }

  // 2. Fallback to D1 uploaded_assets table
  if (context.env.DB) {
    const row = await context.env.DB.prepare(
      'SELECT content_type, data_base64 FROM uploaded_assets WHERE asset_key = ?'
    )
      .bind(key)
      .first<{ content_type: string; data_base64: string }>();
    if (row) {
      const bytes = base64ToUint8Array(row.data_base64);
      const headers = new Headers();
      headers.set('Content-Type', row.content_type || 'application/octet-stream');
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      if (key.endsWith('.svg')) {
        headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
      }
      return new Response(bytes.buffer as ArrayBuffer, { headers });
    }
  }

  return new Response('Not found', { status: 404 });
}
