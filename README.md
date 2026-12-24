# WhatsApp Personal Bot

Run a bot on **your own WhatsApp number** — no Business API, no Meta approval, no monthly fee.

Uses [Baileys](https://github.com/WhiskeySockets/Baileys), the most-maintained unofficial WhatsApp Web library for Node.js.
Logs in via QR code (same as WhatsApp Web). Auth state is saved locally so you only scan once.

---

## Quick start

```bash
# 1. Clone / download this repo
git clone https://github.com/MegaStretch23/whatsapp-personal-bot
cd whatsapp-personal-bot

# 2. Install dependencies  (Node.js 18+ required)
npm install

# 3. Start the bot
npm start
```

On first run, a QR code prints in your terminal.
Open WhatsApp on your phone → **Linked Devices** → **Link a Device** → scan.

The bot stays connected. Re-runs skip the QR (auth is cached in `auth_info_baileys/`).

---

## Built-in commands

Send any of these to yourself (or to any chat you add the bot to):

| Command | Response |
|---------|----------|
| `!ping` | `pong 🏓` |
| `!help` | Command list |
| `!time` | Current server time |
| `!echo <text>` | Repeats your text |

---

## Adding your own commands

Edit `bot.js` — the handler section is clearly marked:

```js
// ── Command router ─────────────────────────────
if (lower === '!ping') {
  await sock.sendMessage(sender, { text: 'pong 🏓' });
}
// Add your own handlers here — access `sock`, `sender`, `msg`, `text`
```

`sock.sendMessage(jid, { text: '...' })` sends a reply.
`sender` is the chat JID (phone number + `@s.whatsapp.net` for DMs).

### Common extensions

- **Reminder bot**: use `node-cron` to schedule `sock.sendMessage` calls
- **Expense tracker**: parse `!log $12 coffee` and append to a CSV
- **Home assistant**: map commands to `node-hid` or MQTT payloads
- **AI assistant**: pipe `text` to an LLM API and reply with the result

---

## Notes

- **One linked device limit**: WhatsApp allows up to 4 linked devices per number. This bot uses one slot.
- **Auth storage**: `auth_info_baileys/` is git-ignored. Back it up — losing it means re-scanning the QR.
- **Rate limits**: WhatsApp bans accounts that send bulk messages. Use this for personal automation only.
- **Unofficial API**: Baileys reverse-engineers the WhatsApp Web protocol. It works, but WhatsApp can change the protocol at any time.

---

## Tech stack

| Layer | Choice |
|-------|--------|
| Protocol | `@whiskeysockets/baileys` v6 |
| Auth | Multi-file auth state (local JSON) |
| QR display | `qrcode-terminal` |
| Logging | `pino` (silent by default) |
| Runtime | Node.js 18+ (ESM) |

---

## License

MIT — do whatever you want, but don't spam people.
