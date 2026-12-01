import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Every card carries a QR code back to the athlete's profile. The code is built
// here so the card can be printed or shared without a third-party image host in
// the page, and it comes back as a data URL that exports cleanly to PNG.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const target = String(body.target || '').slice(0, 300);
    if (!/^https:\/\/[^\s]{8,290}$/.test(target)) {
      return Response.json({ error: 'A valid https target is required' }, { status: 400 });
    }

    const endpoint = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=0&format=png&data=${encodeURIComponent(target)}`;
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      return Response.json({ error: 'The QR service is unavailable' }, { status: 502 });
    }

    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);

    return Response.json({ dataUrl: `data:image/png;base64,${btoa(binary)}`, target });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}