/* Bolta Karigar - speech understanding, listing writer and fair-price engine.
   Pure functions, no network. Rule: a fact enters the listing only if the artisan said it. */
(function (root) {
  const norm = s => s.normalize('NFD').replace(/\u093c/g, '').replace(/\u0901/g, '\u0902')
    .replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d)).replace(/(\d),(?=\d)/g, '$1')
    .replace(/₹/g, ' rs ').toLowerCase();
  // Each token keeps the original word, so we can always show what was actually said.
  const tokens = text => (text.replace(/(\d),(?=\d)/g, '$1').match(/[\p{L}\p{M}\p{N}₹]+/gu) || [])
    .flatMap(w => w.replace(/₹/g, ' ₹ ').replace(/(\d)([^\d\s])/g, '$1 $2').trim().split(/\s+/))
    .map(w => ({ w, n: norm(w).trim() }));
  const re = s => new RegExp('^(' + s + ')$');

  const CRAFTS = [
    { v: 'Banarasi', home: 'Varanasi', verb: 'handwoven', r: re('banarasi|banarsi|banarasee|बनारसी') },
    { v: 'Chikankari', home: 'Lucknow', verb: 'hand-embroidered', r: re('chikan|chikankari|chickan|chikankaari|चिकन|चिकनकारी') },
    { v: 'Moradabad brass', home: 'Moradabad', verb: 'handcrafted', r: re('moradabadi|मुरादाबादी') },
    { v: 'Bhadohi carpet', home: 'Bhadohi', verb: 'hand-knotted', r: re('bhadohi|भदोही') },
    { v: 'Zari-zardozi', home: 'Bareilly', verb: 'hand-embroidered', r: re('zardozi|jardoji|zardosi|जरदोजी|जरदोसी') },
    { v: 'Firozabad glass', home: 'Firozabad', verb: 'handcrafted', r: re('firozabadi|फिरोजाबादी') },
    { v: 'Terracotta', home: 'Gorakhpur', verb: 'hand-moulded', r: re('terracotta|terakota|टेराकोटा') },
    { v: 'Moonj grass', home: 'Prayagraj', verb: 'hand-woven', r: re('moonj|munj|मूंज') }
  ];
  const ITEMS = [
    ['Saree', 'sari|saree|saari|sadi|saadi|sarhi|साडी|साडियां|सारी'], ['Dupatta', 'dupatta|dupata|दुपट्टा'],
    ['Kurta', 'kurta|kurti|kurte|कुर्ता|कुर्ती'], ['Stole', 'stole|shawl|shaal|स्टोल|शाल|शॉल'],
    ['Carpet', 'kaleen|kalin|carpet|galicha|kaalin|कालीन|गलीचा'], ['Durrie', 'dari|durrie|दरी'],
    ['Lamp', 'diya|deepak|lamp|दीया|दिया|दीपक'], ['Plate', 'thali|थाली'], ['Water pot', 'lota|kalash|लोटा|कलश'],
    ['Vase', 'guldasta|guldaan|vase|गुलदान|गुलदस्ता'], ['Bangles', 'chudi|choodi|churi|chudiyan|चूडी|चूडियां'],
    ['Basket', 'tokri|daliya|dalia|टोकरी|डलिया'], ['Toy', 'khilona|khilauna|खिलौना'], ['Idol', 'murti|moorti|मूर्ति']
  ].map(([v, r]) => ({ v, r: re(r) }));
  const COLOURS = [
    ['Red', '#b3202c', 'laal|lal|lalka|laalka|red|लाल|ललका'], ['Green', '#1f7a4d', 'hara|hari|hariyar|hariar|green|हरा|हरी|हरियर'],
    ['Blue', '#234a9f', 'neela|nila|neeli|blue|नीला|नीली'], ['Yellow', '#e9a800', 'peela|pila|peeli|piyar|yellow|पीला|पीली|पियर'],
    ['Pink', '#d64b87', 'gulabi|pink|गुलाबी'], ['White', '#efeae0', 'safed|ujar|ujjar|white|सफेद|उजर|उज्जर'],
    ['Black', '#26222b', 'kaala|kala|kali|kariya|kariyaa|black|काला|काली|करिया'], ['Purple', '#6b3a8c', 'baingani|jamuni|purple|बैंगनी|जामुनी'],
    ['Orange', '#e06a1b', 'narangi|kesariya|orange|नारंगी|केसरिया'], ['Golden', '#c99a2e', 'sunehra|sunahara|sunehri|golden|सुनहरा|सुनहरी'],
    ['Maroon', '#7a1f2e', 'maroon|mehroon|मैरून|महरून']
  ].map(([v, hex, r]) => ({ v, hex, r: re(r) }));
  const MATERIALS = [
    ['silk', 'silk|resham|reshmi|रेशम|रेशमी|सिल्क'], ['cotton', 'cotton|suti|sooti|कॉटन|सूती'], ['zari', 'zari|jari|जरी'],
    ['georgette', 'georgette|jorjet|जॉर्जेट'], ['brass', 'pital|peetal|brass|पीतल'], ['wool', 'oon|wool|ooni|ऊन|ऊनी'],
    ['clay', 'mitti|maati|mati|clay|मिट्टी|माटी'], ['glass', 'kaanch|kanch|glass|कांच'], ['wood', 'lakdi|lakri|wood|लकडी']
  ].map(([v, r]) => ({ v, r: re(r) }));
  const MOTIFS = [
    ['floral', 'phool|phul|fool|ful|phoolon|फूल|फूलों'], ['paisley', 'paisley|kairi|ambi|कैरी|अंबी'], ['buti', 'buti|booti|buta|boota|बूटी|बूटा|बूटे'],
    ['peacock', 'mor|mayur|मोर|मयूर'], ['jaal (trellis)', 'jaal|jaali|jali|जाल|जाली']
  ].map(([v, r]) => ({ v, r: re(r) }));
  const HAND = re('haath|hath|haathe|hathe|hand|handmade|handloom|hathkargha|हाथ|हाथे|हैंडलूम|हथकरघा|हस्तनिर्मित');
  const MACHINE = re('machine|mashin|masheen|powerloom|पावरलूम|मशीन');
  const NOT = re('nahi|nahin|nai|naahi|naikhe|nakhe|na|नहीं|नही|ना|नाहीं|नइखे');
  const WITHOUT = re('bina|bagair|without|बिना|बगैर');

  const NUM = {};
  [['1', 'ek|एक'], ['2', 'do|dui|दो|दुई|दू'], ['3', 'teen|tin|तीन'], ['4', 'char|chaar|चार'], ['5', 'paanch|panch|पांच'],
   ['6', 'chhe|chah|chhah|छह|छः|छे'], ['7', 'saat|sat|सात'], ['8', 'aath|ath|आठ'], ['9', 'nau|नौ'], ['10', 'das|dus|दस'],
   ['11', 'gyarah|gyaarah|ग्यारह'], ['12', 'barah|baarah|बारह'], ['13', 'terah|तेरह'], ['14', 'chaudah|चौदह'], ['15', 'pandrah|pandreh|panrah|पंद्रह|पन्द्रह|पनरह'],
   ['16', 'solah|सोलह'], ['17', 'satrah|सत्रह'], ['18', 'atharah|atthaarah|अठारह'], ['19', 'unnis|उन्नीस'], ['20', 'bees|bis|बीस'],
   ['25', 'pachees|pachis|पच्चीस'], ['30', 'tees|tis|तीस'], ['40', 'chalis|chaalis|चालीस'], ['45', 'paintalis|पैंतालीस'], ['50', 'pachas|pachaas|पचास'],
   ['60', 'saath|साठ'], ['70', 'sattar|सत्तर'], ['80', 'assi|अस्सी'], ['90', 'nabbe|नब्बे'],
   ['1.5', 'dedh|डेढ'], ['2.5', 'dhai|adhai|ढाई|अढाई'], ['1.25', 'sava|सवा']
  ].forEach(([v, k]) => k.split('|').forEach(w => (NUM[norm(w)] = +v)));
  const MULT = [[100, re('sau|सौ')], [1000, re('hazaar|hazar|hajar|hajaar|thousand|हजार')], [100000, re('lakh|लाख')]];
  const HALF = re('saadhe|sadhe|साढे');

  function numbers(t) {
    const out = [];
    for (let i = 0; i < t.length;) {
      let j = i, total = 0, cur = 0, seen = false, add = 0;
      for (; j < t.length; j++) {
        const n = t[j].n, m = MULT.find(x => x[1].test(n));
        if (HALF.test(n) && !cur) { add = 0.5; continue; }
        const val = /^\d+(\.\d+)?$/.test(n) ? +n : Object.hasOwn(NUM, n) ? NUM[n] : null;
        if (val !== null) { if (cur) break; cur = val + add; add = 0; seen = true; }
        else if (m && (seen || m[0] < 100000)) { total += (cur || 1) * m[0]; cur = 0; seen = true; }
        else break;
      }
      if (seen) { out.push({ a: i, b: j, val: total + cur }); i = j; } else i = Math.max(j, i + 1);
    }
    return out;
  }

  const DAY = re('din|dina|dino|dinon|dinan|days|day|दिन|दिनों|दिना'), WEEK = re('hafta|hafte|week|weeks|हफ्ता|हफ्ते'),
    MONTH = re('mahina|mahine|month|months|महीना|महीने'), HOUR = re('ghanta|ghante|hours|घंटा|घंटे'), RS = re('rs|rupaye|rupaya|rupiya|rupay|rupees|rupee|रुपये|रुपए|रुपया|रूपये|रुपिया');
  const CUES = [
    ['cost', re('kharch|kharcha|kharche|lagat|laagat|saman|samaan|saaman|maal|dhaga|dhaaga|material|cost|खर्च|खर्चा|लागत|सामान|माल|धागा')],
    ['offer', re('vyapari|byapari|vyaapari|byopari|bichauliya|dukandar|dukaandar|mahajan|seth|trader|व्यापारी|ब्यापारी|बिचौलिया|दुकानदार|महाजन|सेठ')],
    ['ask', re('daam|dam|kimat|keemat|price|bechna|bechab|bechenge|दाम|कीमत|बेचना|बेचब')]
  ];

  /* expect: the question just asked ('days' | 'cost'), so a bare "pandrah" is understood. */
  function understand(text, expect) {
    const t = tokens(text), f = {}, say = (a, b) => t.slice(a, b).map(x => x.w).join(' ');
    const set = (k, value, a, b, extra) => { if (!f[k]) f[k] = Object.assign({ value, said: say(a, b) }, extra); };
    const negated = i => t.slice(i + 1, i + 4).some(x => NOT.test(x.n)) || (i > 0 && WITHOUT.test(t[i - 1].n));
    t.forEach((x, i) => {
      const c = CRAFTS.find(c => c.r.test(x.n)); if (c && !negated(i)) set('craft', c.v, i, i + 1, { home: c.home, verb: c.verb });
      const it = ITEMS.find(c => c.r.test(x.n)); if (it) set('item', it.v, i, i + 1);
      const co = COLOURS.find(c => c.r.test(x.n)); if (co && !negated(i)) set('colour', co.v, i, i + 1, { hex: co.hex });
      const m = MATERIALS.find(c => c.r.test(x.n));
      if (m && !(NOT.test(t[i + 1]?.n || '') || (i && WITHOUT.test(t[i - 1].n)))) {
        if (!f.material) f.material = { value: m.v, said: x.w };
        else if (!f.material.value.includes(m.v)) { f.material.value += ' and ' + m.v; f.material.said += ', ' + x.w; }
      }
      const mo = MOTIFS.find(c => c.r.test(x.n)); if (mo) set('motif', mo.v, i, i + 1);
    });
    const hi = t.findIndex((x, i) => HAND.test(x.n) && !negated(i)), mi = t.findIndex((x, i) => MACHINE.test(x.n) && !negated(i));
    const handNo = t.findIndex((x, i) => HAND.test(x.n) && negated(i));
    if (hi >= 0 && mi >= 0) f.made = { value: 'mixed', said: t[hi].w + ' + ' + t[mi].w };
    else if (mi >= 0) f.made = { value: 'machine', said: say(mi, mi + 2) };
    else if (hi >= 0) f.made = { value: 'hand', said: say(hi, hi + 3) };
    else if (handNo >= 0) f.made = { value: 'machine', said: say(handNo, handNo + 3) };

    let prev = 0;
    for (const s of numbers(t)) {
      const nx = t[s.b]?.n || '', unit = DAY.test(nx) ? 1 : WEEK.test(nx) ? 7 : MONTH.test(nx) ? 30 : HOUR.test(nx) ? 1 / 8 : 0;
      if (unit) { set('days', Math.max(0.5, Math.round(s.val * unit * 2) / 2), s.a, s.b + 1); prev = s.b; continue; }
      const money = RS.test(nx) || RS.test(t[s.a - 1]?.n || '') || s.val >= 100;
      if (!money) { if (expect === 'days') set('days', s.val, s.a, s.b); continue; }
      let key = null;
      for (let i = s.a - 1; i >= Math.max(prev, s.a - 6) && !key; i--) key = CUES.find(c => c[1].test(t[i].n))?.[0];
      for (let i = s.b; i < Math.min(t.length, s.b + 5) && !key; i++) key = CUES.find(c => c[1].test(t[i].n))?.[0];
      key = key || (expect === 'cost' ? 'cost' : null);
      if (key) set(key, s.val, s.a, s.b + (RS.test(nx) ? 1 : 0));
      prev = s.b;
    }
    return f;
  }

  const BHOJ = re('ba|baa|bani|baani|lagal|binal|banal|banawal|hamaar|hamar|rahal|naikhe|dehla|dela|बा|बानी|लागल|लगल|बिनल|बनल|बनावल|हमार|नइखे|देला'),
    AWA = re('ahai|ahi|hawe|haway|laag|lagat|banaye|kaadhe|hamre|dihin|det|अहै|अहइ|हवै|लाग|काढे|हमरे|देत');
  function dialect(text) {
    const t = tokens(text), hit = r => t.filter(x => r.test(x.n)).map(x => x.w), b = hit(BHOJ), a = hit(AWA);
    if (b.length && b.length >= a.length) return { name: 'Bhojpuri', markers: b };
    if (a.length) return { name: 'Awadhi', markers: a };
    return { name: /[\u0900-\u097f]/.test(text) ? 'Hindi' : 'Hinglish', markers: [] };
  }

  const QUESTIONS = {
    item: 'यह क्या चीज़ है? साड़ी, कुर्ता, कालीन, या कुछ और?',
    made: 'यह हाथ से बनी है या मशीन से?',
    days: 'इसे बनाने में कितने दिन लगे?',
    cost: 'सामान का खर्चा कितने रुपये आया?'
  };
  const nextQuestion = f => ['item', 'made', 'days', 'cost'].find(k => !f[k]) || null;

  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const madeWord = f => f.made?.value === 'hand' ? (f.craft?.verb || 'handmade') : f.made?.value === 'machine' ? 'machine-made' : f.made?.value === 'mixed' ? 'part hand, part machine' : '';
  /* Returns arrays of parts: a plain string, or {t, k} where k is the fact that backs it. */
  function listing(f) {
    const title = [], cap = s => s.replace(/(^|[ -])\w/g, c => c.toUpperCase());
    if (f.colour) title.push({ t: f.colour.value, k: 'colour' });
    if (f.craft) title.push({ t: f.craft.value, k: 'craft' });
    if (f.material) title.push({ t: cap(f.material.value).replace(' And ', ' & '), k: 'material' });
    title.push({ t: f.item?.value || 'Craft piece', k: 'item' });
    const d = [];
    const mw = madeWord(f);
    if (mw) d.push('This ' + (f.item?.value || 'piece').toLowerCase() + ' is ', { t: mw, k: 'made' });
    else d.push('A ' + (f.item?.value || 'piece').toLowerCase());
    if (f.material) d.push(' in ', { t: f.material.value, k: 'material' });
    if (f.motif) d.push(', with ', { t: f.motif.value, k: 'motif' }, ' patterning');
    d.push('.');
    if (f.days) d.push(' It took ', { t: f.days.value + (f.days.value === 1 ? ' day' : ' days'), k: 'days' }, ' of work.');
    if (f.craft) d.push(' ', { t: f.craft.value, k: 'craft' }, ' is a traditional craft of ' + f.craft.home + ', Uttar Pradesh.');
    return { title, desc: d };
  }
  const plain = parts => parts.map(p => typeof p === 'string' ? p : p.t).join('');
  const titleText = l => l.title.map(p => p.t).join(' ');

  /* Fair price: her materials and her days come first. No scraped or invented "market price". */
  function price(f, { wage = 500, margin = 0.15, fee = 0.05 } = {}) {
    if (!f.days || !f.cost) return null;
    const labour = f.days.value * wage, floor = f.cost.value + labour, up = n => Math.ceil(n / 50) * 50;
    const r = { materials: f.cost.value, labour, floor, suggested: up(floor * (1 + margin) / (1 - fee)), wage };
    if (f.offer) { r.offer = f.offer.value; r.offerDaily = Math.round((f.offer.value - f.cost.value) / f.days.value); }
    return r;
  }

  const api = { understand, dialect, nextQuestion, QUESTIONS, listing, plain, titleText, price, inr, madeWord, tokens };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
