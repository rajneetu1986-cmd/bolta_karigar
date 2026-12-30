// Run with: node tests.js   (Node 20 or newer, no packages needed)
const assert = require('node:assert/strict'), E = require('./engine.js'), QR = require('./qr.js'), Tag = require('./tag.js');
let n = 0; const test = async (name, fn) => { await fn(); n++; console.log('ok  ' + name); };
const v = f => Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.value]));
(async () => {
  await test('Hindi, as phone speech recognition writes it', () => assert.deepEqual(v(E.understand('यह लाल बनारसी साड़ी है रेशम की हाथ से बुनी है 15 दिन लगे सामान का खर्चा 3000 रुपये व्यापारी 5000 देता है')),
    { craft: 'Banarasi', item: 'Saree', colour: 'Red', material: 'silk', made: 'hand', days: 15, cost: 3000, offer: 5000 }));
  await test('Bhojpuri', () => { const s = 'ई हरियर बनारसी साड़ी बा, हाथ से बिनल बा, पंद्रह दिन लागल, सामान के खर्चा तीन हजार'; const f = v(E.understand(s)); assert.equal(E.dialect(s).name, 'Bhojpuri'); assert.deepEqual([f.colour, f.made, f.days, f.cost], ['Green', 'hand', 15, 3000]); });
  await test('Awadhi', () => { const s = 'ई सफेद चिकन के कुर्ता अहै, हाथ से काढ़े हन, दस दिन लाग, खर्चा आठ सौ रुपया'; const f = v(E.understand(s)); assert.equal(E.dialect(s).name, 'Awadhi'); assert.deepEqual([f.craft, f.item, f.days, f.cost], ['Chikankari', 'Kurta', 10, 800]); });
  await test('Hinglish and spoken numbers', () => { const f = v(E.understand('Neela silk dupatta, haath se bana, saadhe teen hazaar ka samaan, do hafte lage')); assert.deepEqual([f.cost, f.days], [3500, 14]); });
  await test('"dhai hazaar" is 2500', () => assert.equal(E.understand('kharcha dhai hazaar').cost.value, 2500));
  await test('machine work never becomes handmade', () => { const f = E.understand('laal saree powerloom par bani hai'); assert.equal(f.made.value, 'machine'); assert.ok(!/hand/.test(E.plain(E.listing(f).desc))); });
  await test('"machine se nahi" is hand work', () => assert.equal(E.understand('haath se bani hai, machine se nahi').made.value, 'hand'));
  await test('nothing is invented when it was not said', () => { const f = E.understand('laal saree'); assert.deepEqual(Object.keys(f).sort(), ['colour', 'item']); assert.ok(!/silk|hand|day/.test(E.plain(E.listing(f).desc))); assert.equal(E.nextQuestion(f), 'made'); });
  await test('a short answer is read in the context of the question', () => { assert.equal(E.understand('pandrah', 'days').days.value, 15); assert.equal(E.understand('800', 'cost').cost.value, 800); });
  await test('fair price covers materials and wages', () => { const p = E.price(E.understand('15 din lage kharcha 3000 vyapari 5000 deta hai')); assert.equal(p.floor, 10500); assert.equal(p.suggested, 12750); assert.equal(p.offerDaily, 133); });
  const tag = { id: 'BK-TEST', title: 'Red Banarasi Silk Saree', made: 'handwoven', days: 15, price: 12750, artisan: 'सुनीता देवी', claim: await Tag.claimHash('ABC234', 'BK-TEST') }, tok = await Tag.sign(tag);
  await test('a genuine tag verifies', async () => { const r = await Tag.verify(tok); assert.ok(r.ok); assert.equal(r.tag.artisan, 'सुनीता देवी'); });
  await test('an edited tag is rejected', async () => assert.equal((await Tag.verify(Tag.forge(tok, { price: 99 }))).ok, false));
  await test('garbage is rejected without crashing', async () => assert.equal((await Tag.verify('hello')).ok, false));
  await test('claim code matches only the right code', async () => { assert.equal(await Tag.claimHash('abc234', 'BK-TEST'), tag.claim); assert.notEqual(await Tag.claimHash('ABC235', 'BK-TEST'), tag.claim); });
  await test('QR grid has a valid size', () => assert.equal((QR.encode(tok).length - 17) % 4, 0));
  console.log(`\n${n} tests passed`);
})().catch(e => { console.error('FAILED', e); process.exit(1); });
