# Zenos Arts

**[View the live portfolio](https://prince-sinha75.github.io/zenos-arts/)**

Explore graphite and charcoal portraits, anime and manga illustrations, and custom commissions by Zenos Arts.

![Featured Zenos Arts drawing](Art%20images/Main%20image.jpeg)

## Explore the gallery

Selected Works opens with six pieces. Choose **Show More** to see all ten, or filter by style. Open any drawing to zoom in and browse with the arrow keys or swipe on a phone.

## Commission a drawing

Email [zenos4uu@gmail.com](mailto:zenos4uu@gmail.com) or visit [@zenos.4u on Instagram](https://www.instagram.com/zenos.4u/). Include the subject, preferred style and any deadline.

## Run locally

Use Node.js 24. No dependencies need to be installed.

```sh
node server.mjs
```

Open [the local portfolio](http://127.0.0.1:3000). Run `node --test test.mjs` to check the gallery and simulated email submissions.

## Hosting and email

GitHub Pages serves the static gallery. Its contact form opens a draft in the visitor's email app. The visitor must press Send there.

The Node server sends inquiries through Resend. Set `ARTIST_EMAIL`, `FROM_EMAIL` and `RESEND_API_KEY` in a private `.env` file or the hosting environment. Never commit credentials.

[Deploy the Node service on Render](https://dashboard.render.com/blueprint/new?repo=https://github.com/prince-sinha75/zenos-arts) using `render.yaml`. Supply the API key privately when prompted.

The server discovers artwork in the category folders under `Art images/`. Update the fallback list in `app.js` when adding images to the static site.


For direct delivery, share the deployed Render site URL. It serves the gallery and /inquiry together, so leave inquiry-endpoint empty.

To keep using https://prince-sinha75.github.io/zenos-arts/ instead, set the inquiry-endpoint meta tag in index.html to your actual HTTPS Render URL followed by /inquiry and publish the updated files. Leave the key on Render. With an empty endpoint GitHub Pages uses the email draft fallback.
