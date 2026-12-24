This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## CV and share image

- `public/cv/Omar-Nassar-CV.pdf` is the public CV, linked from the hero and the contact section (`personal.cv`). It is the current cvflow CV (`~/.claude/skills/cv`) without the phone number. Replace this file when the CV changes.
- `scripts/generate-og.mjs` renders `scripts/generate-og.html` to `public/og-image.png`. Run it after a build.
- `scripts/generate-og.html` holds the text of the share image. Change it together with the hero text.

## Work section

- `data/work.ts` holds all texts of the home page section, in English and Dutch: the five cards (`workCards`, strongest first) and the list below them (`alsoBuilt`).
- `components/work/` holds the frame (`WorkCard`), the list (`AlsoBuilt`) and one screen per card. `components/sections/Work.tsx` connects a card `id` to its screen.
- Each screen is a working rebuild with sample data. Do not put real customers, names or messages in it. The `note` of the card says what is real.
- `data/hillclimb.ts` and `public/data/hillclimb-questions.json` are the recorded run of the self-tuning agent. The JSON file loads when the card comes near.
- `components/work/terminal-runs.ts` is copied terminal output. When a tool gets a new version, run the commands again and change the version there and in `data/tools.ts`.
- `showcase` in `data/projects.ts` is for the case study pages only.

## Hero sculpture

- `components/three/Sculpture.tsx` is the hero visual: captions, project links and controls. three.js loads on demand.
- `lib/sculpture-forms.ts` holds the six forms and their order (`ORDER`, most important first). `FORMS` in the component must use the same order.
- `lib/sculpture.ts` is the renderer: one instanced draw call for all balls. The loop stops offscreen. Reduced motion shows a still form.
- Playwright WebKit and headless Chrome are slow here. Judge the motion in a real browser.
