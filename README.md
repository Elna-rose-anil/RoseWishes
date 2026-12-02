# Rose Wishes

Cute, pastel birthday cards you can make in a couple of minutes and send as one little link.

Each card includes:

- a rose-petal shower when it opens
- a letter in one of five fonts
- up to six photos tucked into keepsake polaroids (uploaded from the device gallery)
- a cake with candles to blow out (with a real microphone, or a tap)
- a first slice to cut
- a gentle birthday melody, hearts, confetti
- sharing by link, WhatsApp or the native share sheet

No accounts, no database server, no build step. Cards are saved as small JSON files on the server.

## Run it locally

```bash
cd birthday-cards
node server.js
```

Then open **http://localhost:5180**.

`npm start` works too, if your shell allows npm scripts.

To use a different port:

```powershell
$env:PORT=3000; node server.js
```

## How sharing works

When someone makes a card, the server saves it in `data/cards/<id>.json` and returns a link like:

```
http://localhost:5180/c/1a2b3c4d5e6f
```

The link opens the full card in any browser. The `/created/<id>` page is the “your card is ready” screen with the share buttons.

A localhost link only opens on your own computer. To share with someone else, put the app online (see below) and send the public link.

## Put it online

This is a plain Node HTTP server, so it runs on Render, Railway, Fly.io, a VPS, or any host that can run `node server.js`.

1. Push the `birthday-cards` folder to a Git repository.
2. Create a Node web service with start command `node server.js`.
3. Set the `PORT` environment variable if the host requires it (the server reads `process.env.PORT`).
4. Add a persistent disk mounted at `data` (or set `DATA_DIR` to a persistent path) so cards survive restarts.

Card photos are stored inside the JSON files as compressed data URLs, so you do not need separate file storage. Each photo is resized in the browser before upload, and the server accepts up to six photos per card (about 3 MB of photo data in total).

## Customising

- Themes: `css/base.css` (`.theme-blush`, `.theme-lavender`, `.theme-mint`, `.theme-peach`, `.theme-sky`).
- Letter fonts: `css/card.css` (`.font-caveat`, `.font-dancing`, `.font-playfair`, `.font-quicksand`, `.font-courier`).
- Cake, candles and knife: `css/card.css` + `js/cake.js`.
- Petals, confetti, hearts and music: `js/party.js`.
- Routing, creator form and sharing: `js/main.js`.
- Card validation and storage: `server.js`.

The card markup lives in the `<template id="cardTemplate">` block in `index.html`. User text is always inserted with `textContent`, never raw HTML.
