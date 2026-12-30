# Bolta Karigar

**Handmade in UP. Sold by voice. Checked by QR.**

An artisan speaks about her work in Hindi, Bhojpuri or Awadhi. The app turns only what she said into an English listing, works out a price that pays for her days, and makes a signed QR tag that a buyer can check.

**Live demo:** https://rajneetu1986-cmd.github.io/bolta-karigar/
**Event:** Hack Uttar Pradesh 2026. **Track:** ODOP & Cultural Heritage Tech
**Team:** Neetu Singh, Anoop Mishra

![Five screens of the app](screens.png)

## Try it in one minute

1. Open the live demo in Chrome on Android.
2. Tap the microphone and speak, or tap a sample below it.
3. If the app asks a question, answer it by voice or with a button.
4. On the listing, tap any underlined word to see what the artisan said.
5. Make the tag, then scan it with a second phone.
6. On the buyer page, tap **Test it** to change the maker's name. The tag fails.
7. Try the powerloom sample. The app will not call it handmade.

## The problem

- Uttar Pradesh has 1,30,778 handloom weavers and 60,179 allied workers (4th All India Handloom Census).
- 66.3% of India's weaver households earn less than ₹5,000 a month (same census).
- Machine-made copies of Banarasi sarees are still sold despite the GI tag (TERI).

## What is different

| Feature | How it works |
|---|---|
| Spoken source for every claim | Each fact in the listing links to the words she said. What she did not say is left out. |
| Wage-first price | Materials, plus days at a wage she can change, plus margin and fee. It also shows what a trader's offer leaves her per day. |
| Tag built for copying | An ECDSA P-256 signature stops edits. A hidden one-time code and a colour record help catch photocopied and moved tags. |

## Architecture

![Architecture](architecture.png)

| File | Job |
|---|---|
| `engine.js` | Understands speech, writes the listing, calculates the price |
| `tag.js` | Signs and checks tags with Web Crypto |
| `qr.js` | QR encoder written for this project |
| `app.js`, `index.html`, `style.css` | Screens, microphone, Hindi voice, buyer page |
| `tests.js` | 15 tests. Run `node tests.js` |

There is no build step, server, API key or external library. Fonts load from Google Fonts.

## Run it

Serve the folder with `python3 -m http.server` and open `http://localhost:8000`. To host it, turn on GitHub Pages for the `main` branch.

## Limits of this prototype

- Speech uses the browser's Hindi model. Heavy Bhojpuri or Awadhi will sometimes be misheard, so she can correct the text.
- Dialect understanding is a word list, not a trained model.
- The signing key is public on purpose, for the demo. A real launch keeps it on a server.
- Used codes are remembered on one phone only.
- A tag proves its details were not changed. It cannot prove the artisan told the truth, so the pilot adds identity checks.
- Sample artisans and prices are examples. The app has not yet been tested with working artisans.

## Next

WhatsApp voice notes, a server for keys and codes, trained dialect speech models, split payments, and a pilot with 50 artisans in Varanasi and Lucknow.
