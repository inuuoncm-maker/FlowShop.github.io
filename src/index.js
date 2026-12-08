export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const allowedOrigin = env.ALLOWED_ORIGIN;
    const corsHeaders = {
      'Access-Control-Allow-Origin': origin === allowedOrigin ? allowedOrigin : 'null',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };
    const respond = (body, status = 200) => new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
    });

    const url = new URL(request.url);
    if (url.pathname !== '/api/submit') return respond({ error: 'Not found' }, 404);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
    if (request.method !== 'POST') return respond({ error: 'Method not allowed' }, 405);
    if (origin !== allowedOrigin) return respond({ error: 'Origin tidak diizinkan.' }, 403);

    let data;
    try {
      const contentLength = Number(request.headers.get('Content-Length') || 0);
      if (contentLength > 12000) return respond({ error: 'Ukuran permintaan terlalu besar.' }, 413);
      data = await request.json();
    } catch { return respond({ error: 'Format data tidak valid.' }, 400); }

    // Honeypot sederhana untuk mengurangi spam otomatis.
    if (typeof data.website === 'string' && data.website.trim()) return respond({ ok: true }, 200);
    const fields = {
      artist: [data.artist, 120], title: [data.title, 180], genre: [data.genre, 80],
      audioUrl: [data.audioUrl, 500], coverUrl: [data.coverUrl || '', 500],
      releaseDate: [data.releaseDate || '', 10], notes: [data.notes || '', 2000]
    };
    for (const [name, [value, max]] of Object.entries(fields)) {
      if (typeof value !== 'string' || value.length > max) return respond({ error: `Kolom ${name} tidak valid atau terlalu panjang.` }, 400);
    }
    for (const name of ['artist', 'title', 'genre', 'audioUrl']) {
      if (!fields[name][0].trim()) return respond({ error: `Kolom ${name} wajib diisi.` }, 400);
    }
    for (const name of ['audioUrl', 'coverUrl']) {
      const value = fields[name][0].trim();
      if (!value) continue;
      try { if (new URL(value).protocol !== 'https:') throw new Error(); }
      catch { return respond({ error: `Tautan ${name} harus menggunakan HTTPS.` }, 400); }
    }
    const releaseDate = fields.releaseDate[0].trim();
    if (releaseDate && !/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)) return respond({ error: 'Tanggal rilis tidak valid.' }, 400);

    try {
      await env.DB.prepare(`INSERT INTO submissions (artist, title, genre, audio_url, cover_url, release_date, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .bind(fields.artist[0].trim(), fields.title[0].trim(), fields.genre[0].trim(),
          fields.audioUrl[0].trim(), fields.coverUrl[0].trim() || null, releaseDate || null,
          fields.notes[0].trim() || null)
        .run();
      return respond({ ok: true }, 201);
    } catch (error) {
      console.error('D1 insert failed', error);
      return respond({ error: 'Pengiriman gagal disimpan. Coba lagi nanti.' }, 500);
    }
  }
};
