// İmzalı AAB'yi Google Play kapalı testine (alpha) yükler ve yayınlar.
// Anahtar yalnızca PLAY_SERVICE_ACCOUNT_JSON gizli değişkeninden okunur, hiçbir yere yazılmaz.
import { createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const [aab, version] = process.argv.slice(2);
const PKG = 'com.nur.ezan';
const TRACK = 'alpha'; // Üretim kanalına bilerek dokunulmaz
const HOST = process.env.PLAY_API_HOST ?? 'https://androidpublisher.googleapis.com';
const TOKEN_URL = process.env.PLAY_TOKEN_URL ?? 'https://oauth2.googleapis.com/token';

const fail = (m) => { console.log(`::error::${m}`); process.exit(1); };
if (!aab || !version) fail('Kullanım: play-yukle.mjs <dosya.aab> <sürüm>');
let key;
try { key = JSON.parse(process.env.PLAY_SERVICE_ACCOUNT_JSON); } catch { fail('PLAY_SERVICE_ACCOUNT_JSON geçerli bir JSON değil'); }
if (!key?.client_email || !key?.private_key) fail('PLAY_SERVICE_ACCOUNT_JSON bir hizmet hesabı anahtarı değil');
const notes = readFileSync(new URL('../store/yenilikler.txt', import.meta.url), 'utf8').trim();
if ([...notes].length > 500) fail('Sürüm notu 500 karakteri geçiyor (store/yenilikler.txt)');

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const body = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
  iss: key.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher',
  aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
})}`;
const jwt = `${body}.${createSign('RSA-SHA256').update(body).sign(key.private_key, 'base64url')}`;
const auth = await fetch(TOKEN_URL, {
  method: 'POST',
  body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
});
if (!auth.ok) fail(`Google girişi olmadı (${auth.status})`);
const { access_token } = await auth.json();

async function call(method, path, payload, raw) {
  const r = await fetch(HOST + path, {
    method,
    headers: { authorization: `Bearer ${access_token}`, 'content-type': raw ? 'application/octet-stream' : 'application/json' },
    body: raw ?? (payload ? JSON.stringify(payload) : undefined),
  });
  const text = await r.text();
  if (!r.ok) {
    let m = text;
    try { m = JSON.parse(text).error.message; } catch {}
    throw new Error(`${r.status} ${m}`.replace(/\s+/g, ' ').slice(0, 500));
  }
  return text ? JSON.parse(text) : {};
}

try {
  const app = `/androidpublisher/v3/applications/${PKG}/edits`;
  const { id } = await call('POST', app, {});
  const bundle = await call('POST', `/upload${app}/${id}/bundles?uploadType=media`, null, readFileSync(aab));
  await call('PUT', `${app}/${id}/tracks/${TRACK}`, {
    track: TRACK,
    releases: [{
      name: `Taha ${version}`, versionCodes: [String(bundle.versionCode)], status: 'completed',
      releaseNotes: [{ language: 'tr-TR', text: notes }],
    }],
  });
  try {
    await call('POST', `${app}/${id}:commit`);
    console.log(`Taha ${version} (${bundle.versionCode}) kapalı teste gönderildi.`);
  } catch (e) {
    if (!/changesNotSentForReview/.test(e.message)) throw e;
    await call('POST', `${app}/${id}:commit?changesNotSentForReview=true`);
    console.log('::warning::Yüklendi, ama Play Console > Yayın özeti sayfasından incelemeye elle göndermek gerekiyor.');
  }
} catch (e) { fail(`Play yüklemesi olmadı: ${e.message}`); }
