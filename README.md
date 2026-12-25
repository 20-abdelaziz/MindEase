# MindEase

A private self-care website in English, Arabic (right to left), French and Spanish. People talk or write to one of four companions, note their mood, get a weekly report with small steps to choose from, breathe, keep a journal and read sourced articles.

MindEase offers supportive wellness guidance. It is not therapy, does not diagnose, and is not a crisis service.

## Demo

[![A tour of MindEase: home page, a chat with Kim, the weekly report, relaxation, dark mode and Arabic](docs/demo.webp)](docs/demo.mp4)

[Watch the full video](docs/demo.mp4) (42 seconds). It was filmed on the running site with a sample account.

| | |
| --- | --- |
| ![Home page](docs/home.webp) Home | ![Home page in Arabic, right to left](docs/home-ar.webp) Arabic, right to left |
| ![The four companions](docs/companions.webp) Companions | ![A chat with Kim Possible](docs/chat.webp) Chat |
| ![Weekly report with a chart of each day](docs/week.webp) Weekly report | ![Personal space with the mood of the last 30 days](docs/mood.webp) Personal space |
| ![Breathing exercise in dark mode](docs/relax.webp) Relaxation, dark mode | <img src="docs/mobile.webp" alt="Arabic home page on a phone" width="260"> Phone |

## Run it on your computer

You need Node.js 22 (20.19 or later should also work). No Docker, no database install and no paid account are required.

```bash
npm install
npm run setup        # creates .env with fresh random secrets
npm run db:local     # starts a private PostgreSQL; leave it running
```

In a second terminal:

```bash
npm run db:migrate   # creates the tables and access rules
npm run db:seed      # adds companions, support modes, articles and thoughts
npm run build
npm start            # http://localhost:3000
```

Use `http://localhost:3000`, not `127.0.0.1`: requests from any other address are refused. For development with live reload use `npm run dev` instead of the last two commands.

## What is inside

| Part | Where |
| --- | --- |
| Pages and REST API (Next.js, React, TypeScript, Tailwind) | `src/app`, `src/app/api` |
| Companions, session, recorder, charts | `src/components` |
| Encryption, sign-in, safety, speech, replies | `src/lib` |
| Database models and access rules (Prisma, PostgreSQL) | `prisma` |
| Articles, sources, companion dialogue | `content` |
| Interface text in four languages | `messages` |

### Companions

| Companion | Role | How it answers |
| --- | --- | --- |
| SpongeBob | The Supporter | Names the feeling, reassures, then offers one gentle step |
| Detective Conan | The Analyst | Separates facts from assumptions and asks about patterns |
| Ben 10 | The Best Friend | Casual talk, both sides of an opinion |
| Kim Possible | The Listener | Reflects your words and asks open questions, no unasked advice |

Their texts, voice settings and instructions are in `content/characters.json`; run `npm run db:seed` and restart the site after a change. People can change companion or support mode (Listening, Advice, Guided wellness) in the middle of a session without losing it. All four follow the same safety rules.

**Licences:** these characters belong to their owners, and the pictures in `public/characters` were supplied for a private copy. Get written permission before publishing the site, or replace the names and pictures. Voices are the generic ones installed on the visitor's device; no actor's voice is copied.

### Weekly report

Weeks run for seven days from the day someone finished signing up, on their own clock. When a week ends, `/week` shows the mood of each day, a comparison with the week before, what was part of the better days, and how many sessions, exercises and journal pages there were. It then suggests five small steps with the reason for each. The person picks up to three, ticks them off day by day, and the next report shows how often each was done. The rules are in `src/lib/week.ts`; no AI reads this data, and the report is not a health assessment. Sessions that were not saved are deleted, so they are not counted.

To see a finished report right away, run `npm run demo` while the site is running. It adds a sample account and writes its sign-in details to `.data/demo-account.txt`.

### Look of the site

Language, light or dark, and three site styles (Premium, Calm, Playful) are in the Profile menu and in Settings. The colours and fonts are in `src/app/globals.css`, the layout in `src/app/site.css`.

## Settings and outside services

Every setting is described in `.env.example`.

| Service | Needed? | Without it |
| --- | --- | --- |
| AI model on this computer | Free, optional | See the next row |
| Claude API, **paid** | Optional | The built-in companion answers with prepared sentences. The site says openly that these are not AI. |
| SMTP server for email, often paid | Needed in production for password resets and the Contact page | Emails, including messages from the Contact page, are written to `.data/outbox` |
| Whisper speech to text | Free, runs on your server | Set `SPEECH_ENABLED=false` to hide the microphone |
| Spoken replies | Free, uses voices on the visitor's device | The site says when the device has no voice for the language |
| Hosting and an HTTPS certificate | Needed in production | |

### Free AI replies on your own computer

```bash
npm run ai:local     # first run downloads about 3 GB, then leave it running in its own terminal
```

Set `LOCAL_AI_URL=http://127.0.0.1:8090` in `.env` and restart the site. The helper is for 64-bit Windows with a graphics card of about 4 GB or more; it downloads [llama.cpp](https://github.com/ggml-org/llama.cpp) and [Gemma 4 E2B](https://huggingface.co/ggml-org/gemma-4-E2B-it-GGUF) into `.data/ai` and checks both against their published checksums. Ollama or LM Studio can be used instead: put their address and model name in `LOCAL_AI_URL` and `LOCAL_AI_MODEL`.

- Nothing people write leaves the computer, so no extra consent is asked. The site refuses a `LOCAL_AI_URL` that points anywhere else.
- The model also reads each message for danger that the word patterns miss, before any reply is written.
- When the model is off, the built-in companion answers and the label under the message box says so.
- It is a small model. It understands and answers freely, but it makes more mistakes than Claude, above all in Arabic dialects.
- If a Claude key is set, Claude is used instead unless `AI_PROVIDER=local`.

### Claude replies

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

With `AI_PROVIDER=auto`, Claude is used when `ANTHROPIC_API_KEY` is set, before any local model. After an `ant auth login` sign-in with no key, set `AI_PROVIDER=claude`. Restart the site after changing either.

- Conversation text goes to Anthropic only for people who agreed to it in onboarding or Settings. The site does not add their name or email.
- The default model, `claude-opus-5-6`, requires 30-day data retention by Anthropic. Say so in your privacy policy, and check your agreement with Anthropic before going live.
- If Claude declines or cannot be reached, the built-in companion answers and the label under the message box changes.

### Voice

The first recording downloads the Whisper model from Hugging Face into `.data/models` (a few hundred megabytes), so it takes longer. After that no internet is needed. Recordings can last two minutes. Whisper supports all four languages; its accuracy on Arabic dialects varies, so people can turn a recording into text and correct it before sending. A larger `SPEECH_MODEL` may be more accurate but is slower.

The sound is discarded after it becomes text unless the person turns on audio storage. Stored audio is encrypted, and only its owner can open or delete it. Nothing is used for training.

Browsers allow the microphone only on `localhost` or HTTPS.

## Tests

```bash
npm run test:unit
npm run test:integration   # needs a build and the running database
npm run test:security      # scans code and browser files, then checks packages
npm run typecheck
```

Integration tests start the built site on port 3100 and use the real database, with a local stand-in for the Claude API, so they cost nothing. They create accounts ending in `@mindease.test` and delete them afterwards. They cover the public pages, sign-in, password reset, the weekly report, consent, sessions, streaming, urgent messages, isolation between people, export, deletion, rate limits and administration.

## Security and privacy

- **Passwords:** Argon2id. Session and reset tokens are stored only as keyed hashes. Reset links work once, for 30 minutes.
- **Encryption at rest:** AES-256-GCM with a separate key per person, wrapped by `MASTER_KEY`. This covers messages, journal pages, moods with their scores and notes, weekly steps, and recordings. Dates, the chosen companion and support mode, language, name and email are not encrypted this way.
- **Not end-to-end encrypted:** the server must read a message to answer it, so whoever holds both the server and `MASTER_KEY` could read content.
- **Isolation:** the site connects as a restricted database role, and PostgreSQL row level security returns only the signed-in person's rows.
- **Requests:** strict validation, same-origin checks, rate limits, a nonce-based content security policy, and httpOnly SameSite cookies.
- **Roles:** administrators see totals and the audit log, never content. Grant the role with `npm run admin:grant -- person@example.com`.
- **Control:** people can export everything, delete single items, all sessions, or the whole account. Sessions they choose not to save are deleted when they end; abandoned ones are removed after 24 hours.

## Going live

1. Use a managed PostgreSQL with encrypted storage and TLS. Create the restricted role with `login nosuperuser nobypassrls`, then set `DATABASE_URL` (restricted role) and `DIRECT_DATABASE_URL` (owner).
2. Set `APP_URL` to your `https://` address and put an HTTPS proxy in front of the site.
3. Make the proxy set `X-Forwarded-For` itself, and do not expose the Node port directly. Rate limits rely on that address.
4. Keep `.env` out of version control, in your host's secret store. Back up `MASTER_KEY` separately from the database: without it, stored content cannot be recovered.
5. Set `SMTP_URL`, `MAIL_FROM` and `CONTACT_EMAIL`, and keep `DATA_DIR` on a persistent private disk.
6. Run `npm run db:migrate` and `npm run db:seed` on each release that changes them.
7. Have a lawyer review the privacy policy and terms for your countries, and a mental health professional review the companion dialogue, articles and safety wording. Neither review has been done.

## Content sources and things to verify

- Articles are written for MindEase from public health sources listed under each one, with links and access dates. Full MedlinePlus text is available in English and Spanish only. `npm run library:import` refreshes it.
- CDC material is generally free to reuse, but the terms of each page were not checked one by one.
- Helplines for Egypt, the United States, the United Kingdom, France and Spain were checked by web search. The general emergency numbers (123, 911, 999, 112) were not checked against an official source. Verify all numbers before launch and at regular intervals; they are in `src/lib/helplines.ts` and `messages`.
- Urgent messages are detected by word patterns in four languages, plus the AI model when one is on. This can miss messages, so the Urgent help link is always visible.
- Arabic, French and Spanish text has not been reviewed by native speakers.

## Reminders

A reminder appears inside the site after the chosen time, and people can add a daily reminder to their own calendar with an `.ics` file. The site does not send push notifications or reminder emails.
