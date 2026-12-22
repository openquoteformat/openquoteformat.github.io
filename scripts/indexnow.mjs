// Tells the search engines of IndexNow (Bing among them) which pages are new or have a new lastmod. The key is the <key>.txt file at the root.
// Before publishing: curl -sfo before.xml https://openquoteformat.org/sitemap.xml    Once the new pages are online: node scripts/indexnow.mjs before.xml --send
// Without --send it only shows the list. Arguments: [before [after]], each a file or an address (default: the online sitemap, then the local one).
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HOST = readFileSync(join(SITE, 'CNAME'), 'utf8').trim();
const stop = (message) => { console.error(message); process.exit(1); };

const options = process.argv.slice(2).filter((a) => a.startsWith('--'));
const [before = `https://${HOST}/sitemap.xml`, after = join(SITE, 'sitemap.xml'), ...extra] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
let send = false, endpoint = 'https://api.indexnow.org/indexnow';
for (const option of options) {
  if (option === '--send') send = true;
  else if (option.startsWith('--endpoint=')) endpoint = option.slice('--endpoint='.length); // to try the sending on a local server
  else stop(`unknown option: ${option}`);
}
if (extra.length) stop(`too many arguments: ${extra.join(' ')}`);

/** address -> lastmod of a sitemap. An unreadable or empty sitemap stops the script: comparing with nothing would send every page. */
async function sitemap(source) {
  let xml;
  if (/^https?:\/\//.test(source)) {
    const answer = await fetch(source);
    if (!answer.ok) stop(`${source}: HTTP ${answer.status}`);
    xml = await answer.text();
  } else xml = readFileSync(source, 'utf8');
  const pages = new Map([...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, url]) => [
    /<loc>([^<]*)<\/loc>/.exec(url)?.[1].replaceAll('&amp;', '&'),
    /<lastmod>([^<]*)<\/lastmod>/.exec(url)?.[1] ?? '',
  ]));
  if (!pages.size) stop(`${source}: no page found`);
  return pages;
}

const old = await sitemap(before);
const urlList = [...await sitemap(after)]
  .filter(([url, date]) => url?.startsWith(`https://${HOST}/`) && old.get(url) !== date)
  .map(([url]) => url);

console.log(`${urlList.length} new or changed page(s)`);
for (const url of urlList) console.log(`  ${url}`);
if (!urlList.length) process.exit(0);
if (!send) { console.log('nothing sent (add --send, once these pages are online)'); process.exit(0); }

const key = readdirSync(SITE).map((name) => /^([0-9a-f]{32})\.txt$/.exec(name)?.[1]).find(Boolean);
if (!key) stop('no <key>.txt file at the root of the site');
const answer = await fetch(endpoint, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key, urlList }),
});
// 200: received; 202: received, the key is still to be checked
if (answer.status !== 200 && answer.status !== 202) stop(`${endpoint}: HTTP ${answer.status} ${await answer.text()}`);
console.log(`sent to ${endpoint}: HTTP ${answer.status}`);
