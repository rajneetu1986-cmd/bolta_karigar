/* Screen logic. All understanding is in engine.js, all signing in tag.js. */
const $ = id => document.getElementById(id), { inr } = Engine;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('bk-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('bk-' + k, JSON.stringify(v)); } catch { /* storage is off */ } } };
// Where printed QR codes point. On GitHub Pages this is the site's own address.
const BASE = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : 'https://rajneetu1986-cmd.github.io/bolta-karigar/';

const SAMPLES = [
  ['हिंदी', 'यह लाल बनारसी साड़ी है, रेशम की, हाथ से बुनी है, बूटी का काम है। 15 दिन लगे। सामान का खर्चा 3000 रुपये। व्यापारी 5000 देता है।', 'सुनीता देवी', 'वाराणसी'],
  ['भोजपुरी', 'ई हरियर बनारसी साड़ी बा, रेशम के, हाथ से बिनल बा। बीस दिन लागल। धागा के खर्चा चार हजार रुपिया।', 'सुनीता देवी', 'वाराणसी'],
  ['अवधी', 'ई सफेद चिकन के कुर्ता अहै, सूती, हाथ से काढ़े हन, फूल बने अहैं। दस दिन लाग।', 'रेशमा बानो', 'लखनऊ'],
  ['मशीन वाली साड़ी', 'यह नीली साड़ी है, पावरलूम पर बनी है। एक दिन लगा। सामान का खर्चा 600 रुपये।', 'सुनीता देवी', 'वाराणसी']
];
let S = { facts: {}, extra: {}, wage: 500, price: null, photo: null, colours: [] }, current = null;

/* ---------- voice ---------- */
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, asking = null;
const speak = t => { if (!window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'hi-IN'; u.rate = 0.92; speechSynthesis.speak(u); };
const msg = t => ($('micmsg').textContent = t);
$('mic').onclick = () => {
  if (rec) { rec.stop(); return; }
  if (!Rec) { msg('इस ब्राउज़र में माइक नहीं चलता। Chrome में खोलिए, या नीचे लिखिए।'); return; }
  window.speechSynthesis?.cancel();
  const before = $('said').value.trim(), field = asking; let final = '';
  rec = new Rec(); rec.lang = 'hi-IN'; rec.interimResults = true; rec.continuous = false;
  rec.onresult = e => { final = [...e.results].map(r => r[0].transcript).join(' '); msg(final); };
  rec.onerror = e => msg({ 'not-allowed': 'माइक की अनुमति दीजिए। Please allow the microphone.', network: 'इंटरनेट नहीं मिला। आप लिख भी सकते हैं।', 'no-speech': 'आवाज़ नहीं आई। फिर से बोलिए।' }[e.error] || 'फिर से कोशिश कीजिए।');
  rec.onend = () => { rec = null; $('mic').classList.remove('live'); if (final) { S.sample = false; msg('सुन लिया'); field ? answer(field, final) : hear((before ? before + '। ' : '') + final); } };
  $('mic').classList.add('live'); msg('सुन रही हूँ...');
  try { rec.start(); } catch { rec = null; $('mic').classList.remove('live'); }
};

/* ---------- step 1: listen, then ask only for what is missing ---------- */
function answer(field, text) {
  const got = Engine.understand(text, field);
  if (field === 'made' && !got.made && /^(haan|ha|हां|हाँ|जी)/i.test(text)) { ask('made', true); return; }
  Object.entries(got).forEach(([k, v]) => { if (!S.facts[k]) S.extra[k] = v; });
  refresh(true);
}
const hear = (text, talk = true) => { $('said').value = text; refresh(talk); };
function refresh(talk) {
  const text = $('said').value.trim();
  S.facts = { ...S.extra, ...Engine.understand(text) }; S.price = null;
  const F = S.facts, d = Engine.dialect(text), names = { item: 'चीज़', craft: 'कला', colour: 'रंग', material: 'सामान', motif: 'डिज़ाइन', made: 'बनावट', days: 'दिन', cost: 'खर्चा', offer: 'व्यापारी का दाम', ask: 'दाम' };
  $('heard').innerHTML = text ? `<span>बोली: <b>${d.name}</b></span>` + Object.keys(names).filter(k => F[k]).map(k => `<span>${names[k]}: <b>${esc(F[k].said)}</b></span>`).join('') : '';
  const q = text ? Engine.nextQuestion(F) : null;
  q ? ask(q, talk) : ($('ask').hidden = true, asking = null);
  if (text && !q && talk) msg('सब समझ आ गया'), speak('धन्यवाद। अब आगे बढ़िए।');
  $('next1').disabled = !F.item || !F.made;
}
function ask(k, talk) {
  asking = k; $('ask').hidden = false; $('q').textContent = Engine.QUESTIONS[k];
  const opts = { item: ['साड़ी', 'कुर्ता', 'दुपट्टा', 'कालीन'], made: ['हाथ से', 'मशीन से'], days: ['5 दिन', '10 दिन', '15 दिन'], cost: ['500 रुपये', '1000 रुपये', '3000 रुपये'] }[k];
  $('quick').innerHTML = opts.map(o => `<button>${o}</button>`).join('');
  $('quick').querySelectorAll('button').forEach(b => (b.onclick = () => answer(k, b.textContent)));
  if (talk) { speak(Engine.QUESTIONS[k]); msg('बटन दबाकर जवाब दीजिए'); }
}
$('said').oninput = () => { S.sample = false; refresh(false); };
$('samples').innerHTML = SAMPLES.map(s => `<button>${s[0]}</button>`).join('');
[...$('samples').children].forEach((b, i) => (b.onclick = () => { S.extra = {}; S.photo = null; S.sample = true; $('name').value = SAMPLES[i][2]; $('village').value = SAMPLES[i][3]; hear(SAMPLES[i][1]); }));
$('next1').onclick = () => { step(2); };

/* ---------- step 2: listing, evidence and fair price ---------- */
function drawSwatch() {
  const c = $('photo'), x = c.getContext('2d'), base = S.facts.colour?.hex || '#5a4b8a', gold = S.facts.colour?.value === 'White' ? '#c9b98f' : '#f0c24b';
  c.width = 640; c.height = 480; x.fillStyle = base; x.fillRect(0, 0, 640, 480);
  x.globalAlpha = 0.1; x.fillStyle = '#000'; for (let i = 0; i < 640; i += 4) x.fillRect(i, 0, 1.5, 480); x.fillStyle = '#fff'; for (let i = 0; i < 480; i += 4) x.fillRect(0, i, 640, 1.2); x.globalAlpha = 1;
  const buti = (cx, cy, s) => { x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = gold; for (let a = -2; a <= 2; a++) { x.save(); x.rotate(a * 0.55); x.beginPath(); x.ellipse(0, -15, 4.2, 12, 0, 0, 7); x.fill(); x.restore(); } x.fillRect(-1, 0, 2, 16); x.beginPath(); x.ellipse(6, 9, 6, 2.6, -0.6, 0, 7); x.ellipse(-6, 9, 6, 2.6, 0.6, 0, 7); x.fill(); x.restore(); };
  for (let r = 0; r < 5; r++) for (let k = 0; k < 9; k++) buti(40 + k * 76 + (r % 2) * 38, 45 + r * 68, 1);
  x.fillStyle = gold; x.fillRect(0, 372, 640, 108); x.fillStyle = base; x.fillRect(0, 380, 640, 5); x.fillRect(0, 466, 640, 5);
  for (let k = 0; k < 14; k++) { x.beginPath(); x.moveTo(k * 48, 456); x.quadraticCurveTo(k * 48 + 24, 366, k * 48 + 48, 456); x.quadraticCurveTo(k * 48 + 24, 420, k * 48, 456); x.fill(); x.beginPath(); x.arc(k * 48, 408, 6, 0, 7); x.fill(); }
}
function mainColours() {
  const c = $('photo'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, bins = {};
  for (let i = 0; i < d.length; i += 64) { const k = [d[i], d[i + 1], d[i + 2]].map(v => v >> 5).join(); const b = (bins[k] ||= [0, 0, 0, 0]); b[0]++; b[1] += d[i]; b[2] += d[i + 1]; b[3] += d[i + 2]; }
  const out = []; for (const b of Object.values(bins).sort((a, b) => b[0] - a[0])) { const rgb = b.slice(1).map(v => Math.round(v / b[0])); if (out.every(o => Math.hypot(...o.map((v, i) => v - rgb[i])) > 70)) out.push(rgb); if (out.length === 3) break; }
  return out.map(r => r.map(v => v.toString(16).padStart(2, '0')).join(''));
}
function usePhoto() {
  const has = !!S.photo; $('phototag').textContent = has ? 'Photo, light levels balanced' : 'Sample picture, drawn by the app';
  if (!has) { drawSwatch(); S.colours = S.sample ? mainColours() : []; return; /* no real photo, so no colour record */ }
  const c = $('photo'), x = c.getContext('2d'), im = S.photo, s = Math.min(1, 1000 / im.width); c.width = im.width * s; c.height = im.height * s; x.drawImage(im, 0, 0, c.width, c.height);
  // Stretch brightness only, equally on all channels, so the true colour of the cloth is kept.
  const I = x.getImageData(0, 0, c.width, c.height), d = I.data, h = Array(256).fill(0); for (let i = 0; i < d.length; i += 4) h[Math.max(d[i], d[i + 1], d[i + 2])]++;
  let n = 0, hi = 255; while (hi > 60 && (n += h[hi]) < d.length / 400) hi--; const g = Math.min(1.6, 250 / hi); for (let i = 0; i < d.length; i++) if (i % 4 !== 3) d[i] = d[i] * g; x.putImageData(I, 0, 0); S.colours = mainColours();
}
$('file').onchange = e => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { S.photo = im; usePhoto(); URL.revokeObjectURL(im.src); }; im.onerror = () => ($('phototag').textContent = 'This photo could not be opened'); im.src = URL.createObjectURL(f); };
const parts = a => a.map(p => typeof p === 'string' ? esc(p) : `<mark tabindex="0" data-k="${p.k}">${esc(p.t)}</mark>`);
function showListing() {
  const L = Engine.listing(S.facts); $('title').innerHTML = parts(L.title).join(' '); $('desc').innerHTML = parts(L.desc).join('');
  $('proof').textContent = 'Tap any underlined word to see what the artisan said.';
  document.querySelectorAll('#s2 mark').forEach(m => { const show = () => { document.querySelectorAll('mark.on').forEach(o => o.classList.remove('on')); m.classList.add('on'); $('proof').innerHTML = `The artisan said: <b>“${esc(S.facts[m.dataset.k].said)}”</b>`; }; m.onclick = show; m.onkeydown = e => { if (e.key === 'Enter') show(); }; });
  const miss = [['material', 'material'], ['motif', 'design'], ['craft', 'craft name']].filter(([k]) => !S.facts[k]).map(x => x[1]);
  $('missing').textContent = miss.length ? 'Left out because the artisan did not say it: ' + miss.join(', ') + '.' : '';
}
function showPrice() {
  const p = Engine.price(S.facts, { wage: S.wage }), box = $('pricebox');
  if (!p) { box.innerHTML = `<div><h3>सही दाम <small>Fair price</small></h3><p>Days and material cost are needed to work out a fair price. Go back and answer the question.</p><label>दाम ₹ <small>Or set a price</small><input id="final" inputmode="numeric" value="${S.price || S.facts.ask?.value || ''}"></label></div>`; $('final').oninput = e => (S.price = +e.target.value || 0); return; }
  S.price ??= p.suggested; const w = v => (v / p.suggested * 100).toFixed(1);
  box.innerHTML = `<div><h3>सही दाम <small>Fair price, from her own costs and days</small></h3><div class="big">${inr(p.suggested)}</div>
  <div class="bar"><i style="width:${w(p.materials)}%;background:var(--indigo)">${inr(p.materials)}</i><i style="width:${w(p.labour)}%;background:var(--sindoor)">${inr(p.labour)}</i><i style="flex:1;background:#8a5f00">${inr(p.suggested - p.floor)}</i></div>
  <p class="small">Materials ${inr(p.materials)}, ${S.facts.days.value} days of work at ${inr(S.wage)} is ${inr(p.labour)}, margin and 5% platform fee ${inr(p.suggested - p.floor)}.</p>
  ${p.offer ? `<p class="warn">व्यापारी का दाम ${inr(p.offer)}: सामान निकालकर ${p.offerDaily > 0 ? `रोज़ के सिर्फ ${inr(p.offerDaily)} बचते हैं` : 'घाटा होता है'}।<br><small>The trader's offer leaves her ${p.offerDaily > 0 ? inr(p.offerDaily) + ' a day' : 'with a loss'} after materials.</small></p>` : ''}
  <div class="grid"><label>एक दिन की मज़दूरी ₹ <small>Day wage</small><input id="wage" type="number" min="100" step="50" value="${S.wage}"></label><label>आपका दाम ₹ <small>Her final price. She decides.</small><input id="final" type="number" min="0" step="50" value="${S.price}"></label></div><p id="low" class="warn" ${S.price < p.floor ? '' : 'hidden'}>यह दाम आपकी लागत और मज़दूरी से कम है।<br><small>This is below her costs and wages.</small></p></div>`;
  $('wage').onchange = e => { S.wage = Math.max(100, +e.target.value || 500); S.price = null; showPrice(); };
  $('final').oninput = e => { S.price = +e.target.value || 0; $('low').hidden = S.price >= p.floor; };
}
const HI = { Red: 'लाल', Green: 'हरी', Blue: 'नीली', Yellow: 'पीली', Pink: 'गुलाबी', White: 'सफेद', Black: 'काली' };
$('read').onclick = () => { const F = S.facts; speak([F.colour && (HI[F.colour.value] || F.colour.said), F.craft?.said, F.item?.said].filter(Boolean).join(' ') + '. ' + ({ hand: 'हाथ से बनी है। ', machine: 'मशीन से बनी है। ', mixed: 'कुछ काम हाथ का है, कुछ मशीन का। ' }[F.made.value]) + (F.days ? F.days.value + ' दिन लगे। ' : '') + (S.price ? 'दाम ' + S.price + ' रुपये।' : '')); };
$('back1').onclick = () => step(1);

/* ---------- step 3: signed tag ---------- */
$('next2').onclick = async () => {
  if (!$('name').value.trim()) { $('name').focus(); $('name').placeholder = 'नाम ज़रूरी है'; return; }
  if (!window.crypto?.subtle) { $('next2').textContent = 'Open this page over https to make a tag'; return; }
  store.set('me', ['name', 'village', 'phone', 'upi'].map(k => $(k).value.trim()));
  const F = S.facts, claim = Tag.code(), id = 'BK-' + Tag.code(), d = new Date();
  const tag = { id, title: Engine.titleText(Engine.listing(F)), made: Engine.madeWord(F), days: F.days?.value || '', price: S.price || '', artisan: $('name').value.trim(), village: $('village').value.trim(), home: F.craft?.home || '', date: [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'), colours: S.colours.join(), claim: await Tag.claimHash(claim, id), phone: $('phone').value.replace(/\D/g, ''), upi: $('upi').value.trim() };
  current = { tag, claim, token: await Tag.sign(tag) }; const url = BASE + '#v=' + current.token;
  QR.draw($('qr'), url, 900); $('tagtitle').textContent = tag.title; $('tagwho').textContent = [tag.artisan, tag.village].filter(Boolean).join(', '); $('tagid').textContent = tag.id; $('claim').textContent = claim;
  $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(`${tag.title}\n${tag.made ? tag.made[0].toUpperCase() + tag.made.slice(1) : ''}${tag.days ? ', ' + tag.days + ' days of work' : ''}\n${tag.price ? inr(tag.price) : ''}\nBy ${tag.artisan}${tag.village ? ', ' + tag.village : ''}\nCheck its origin: ${url}`);
  const shop = store.get('shop', []); shop.unshift({ t: tag.title, p: tag.price, k: current.token }); store.set('shop', shop.slice(0, 30)); showShop(); step(3); speak(tag.artisan + ' जी, आपका टैग तैयार है।');
};
$('save').onclick = () => { const q = $('qr'), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = q.width + 80; c.height = q.height + 230; x.fillStyle = '#ffc21a'; x.fillRect(0, 0, c.width, c.height); x.drawImage(q, 40, 40); x.fillStyle = '#17104a'; x.textAlign = 'center'; [[current.tag.title, 38, 700], [$('tagwho').textContent, 32, 500], [current.tag.id, 28, 500]].forEach(([t, s, w], i) => { x.font = `${w} ${s}px Poppins,sans-serif`; x.fillText(t, c.width / 2, q.height + 95 + i * 50, c.width - 60); }); const a = document.createElement('a'); a.download = current.tag.id + '.png'; a.href = c.toDataURL('image/png'); a.click(); };
$('open').onclick = () => (location.hash = 'v=' + current.token);
$('again').onclick = () => { S = { facts: {}, extra: {}, wage: S.wage, price: null, photo: null, colours: [] }; $('said').value = ''; refresh(false); step(1); };
function showShop() { const s = store.get('shop', []); $('shop').hidden = !s.length; $('shoplist').innerHTML = s.map(x => `<a href="#v=${encodeURIComponent(x.k)}"><span>${esc(x.t)}</span><b>${x.p ? inr(x.p) : ''}</b></a>`).join(''); }
function step(n) { [1, 2, 3].forEach(i => ($('s' + i).hidden = i !== n)); document.querySelectorAll('nav b').forEach(b => b.classList.toggle('on', +b.dataset.s === n)); if (n === 2) { showListing(); usePhoto(); showPrice(); } window.speechSynthesis?.cancel(); scrollTo(0, 0); }

/* ---------- buyer view ---------- */
async function verifyView(token, forged) {
  $('make').hidden = $('steps').hidden = true; $('verify').hidden = false;
  if (!window.crypto?.subtle) { $('verdict').className = 'bad'; $('verdict').innerHTML = '<b>Cannot check here</b>Open this link in Chrome over https.'; return; }
  const { ok, tag: t } = await Tag.verify(token), V = $('verdict'); V.className = ok ? 'ok' : 'bad'; const hand = /hand/.test(t?.made || '') && !/machine/.test(t.made);
  V.innerHTML = ok ? `<b>Tag is genuine</b>${hand ? 'Declared handmade by ' : 'Made by '}${esc(t.artisan)}${t.village ? ', ' + esc(t.village) : ''}. Nothing on it has been changed.` : '<b>Do not trust this tag</b>' + (t ? 'Its details were changed after it was signed.' : 'This is not a Bolta Karigar tag.');
  if (!t) { $('cert').innerHTML = ''; return; }
  const cols = String(t.colours || '').split(',').filter(c => /^[0-9a-f]{6}$/.test(c));
  const row = (a, b) => b ? `<dt>${a}</dt><dd>${esc(b)}</dd>` : '';
  $('cert').innerHTML = `<h2>${esc(t.title)}</h2><dl>${row('Made', t.made)}${row('Work', t.days && t.days + ' days')}${row('Artisan', [t.artisan, t.village].filter(Boolean).join(', '))}${row('Craft home', t.home && t.home + ', Uttar Pradesh')}${row('Price', t.price && inr(t.price))}${row('Tagged on', t.date)}${row('Tag number', t.id)}${cols.length ? `<dt>Colours</dt><dd>${cols.map(c => `<span class="sw" style="background:#${c}"></span>`).join('')}</dd>` : ''}</dl>
  ${cols.length ? '<p class="note">Hold the piece next to these colours. If they do not match, the tag was moved from another piece.</p>' : ''}
  ${ok ? `<h3>Is this the original tag, or a photocopy?</h3><label for="cc">Scratch the tag and type the hidden code</label><input id="cc" maxlength="6" autocapitalize="characters" autocomplete="off"><button class="go" id="ccgo">Check the code</button><p class="note" id="ccout" role="status" hidden></p>
  ${/^\d{10,13}$/.test(t.phone) ? `<a class="line" target="_blank" rel="noopener" href="https://wa.me/${t.phone.length === 10 ? '91' + t.phone : t.phone}?text=${encodeURIComponent('Namaste, I want to buy: ' + t.title + ' (' + t.id + ')')}">Order on WhatsApp</a>` : ''}
  ${/^[\w.-]+@[\w.-]+$/.test(t.upi) ? `<a class="line" href="upi://pay?${new URLSearchParams({ pa: t.upi, pn: t.artisan, am: t.price, cu: 'INR', tn: t.id })}">Pay the artisan by UPI</a>` : ''}
  <button class="line" id="forge">Test it: change the maker's name on this tag</button>` : ''}
  ${forged ? '<button class="line" id="unforge">Go back to the genuine tag</button>' : ''}<a class="line" href="#">Make a tag for my own craft</a>`;
  if (ok) {
    $('ccgo').onclick = async () => { const o = $('ccout'), good = await Tag.claimHash($('cc').value, t.id) === t.claim, used = store.get('claims', {}); o.hidden = false;
      if (!good) o.textContent = 'This code does not belong to this tag. The tag may be a copy.';
      else if (used[t.id]) o.textContent = 'This code was already used on ' + used[t.id] + '. If that was not you, the tag may be a copy.';
      else { used[t.id] = new Date().toLocaleString('en-IN'); store.set('claims', used); o.textContent = 'Original tag. The piece is now registered to you, and this code will not work again. (In this prototype the record is kept on this phone.)'; } };
    $('forge').onclick = () => { verifyView(Tag.forge(token, { artisan: 'Fake Trader' }), token); scrollTo(0, 0); };
  }
  if (forged) $('unforge').onclick = () => { verifyView(forged); scrollTo(0, 0); };
}
function route() { const m = location.hash.match(/^#v=(.+)/); if (m) { let k = m[1]; try { k = decodeURIComponent(k); } catch { /* keep as is */ } verifyView(k); scrollTo(0, 0); } else { $('verify').hidden = true; $('make').hidden = $('steps').hidden = false; } }
addEventListener('hashchange', route);
store.get('me', []).forEach((v, i) => ($(['name', 'village', 'phone', 'upi'][i]).value = v));
showShop(); step(1); route();
