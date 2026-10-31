/**
 * WhatsApp Personal Bot — Baileys QR-login starter
 * Uses @whiskeysockets/baileys (unofficial WhatsApp Web protocol)
 * No Business API or Meta approval needed — runs on your own number.
 *
 * Setup:  npm install
 * Run:    npm start
 * First run shows a QR code — scan it with WhatsApp > Linked Devices > Link a Device.
 * Auth is saved to ./auth_info_baileys/  (git-ignored by default).
 */

import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeInMemoryStore,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import qrTerminal from 'qrcode-terminal';

const logger = pino({ level: 'silent' }); // set 'debug' for verbose output

// In-memory message store (optional, aids reply look-ups)
const store = makeInMemoryStore({ logger });
store.readFromFile('./baileys_store.json');
setInterval(() => store.writeToFile('./baileys_store.json'), 10_000);

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger,
    printQRInTerminal: false, // we handle it ourselves below
    auth: state,
    // Reduce WA Web fingerprint churn
    browser: ['WhatsApp Bot', 'Chrome', '124.0'],
  });

  store.bind(sock.ev);

  // ── QR code ──────────────────────────────────────────────────────────────
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('\n📱  Scan this QR code with WhatsApp → Linked Devices → Link a Device:\n');
      qrTerminal.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const shouldReconnect =
        new Boom(lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('Connection closed. Reconnecting:', shouldReconnect);
      if (shouldReconnect) startBot();
    } else if (connection === 'open') {
      console.log('✅  Connected to WhatsApp!');
    }
  });

  // ── Persist credentials ───────────────────────────────────────────────────
  sock.ev.on('creds.update', saveCreds);

  // ── Message handler ───────────────────────────────────────────────────────
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      if (!msg.message) continue;
      if (msg.key.fromMe) continue; // ignore own messages

      const sender = msg.key.remoteJid;
      const text =
        msg.message.conversation ||
        msg.message.extendedTextMessage?.text ||
        '';

      if (!text) continue;

      console.log(`📨  ${sender}: ${text}`);

      // ── Command router ────────────────────────────────────────────────────
      const lower = text.trim().toLowerCase();

      if (lower === '!ping') {
        await sock.sendMessage(sender, { text: 'pong 🏓' });
      } else if (lower === '!help') {
        await sock.sendMessage(sender, {
          text: [
            '*Personal WhatsApp Bot commands*',
            '!ping  — latency check',
            '!help  — this menu',
            '!time  — current server time',
            '!echo <text>  — repeat your text',
          ].join('\n'),
        });
      } else if (lower === '!time') {
        await sock.sendMessage(sender, {
          text: `🕐  ${new Date().toLocaleString()}`,
        });
      } else if (lower.startsWith('!echo ')) {
        const reply = text.slice(6);
        await sock.sendMessage(sender, { text: reply });
      }
      // Add your own handlers here — access `sock`, `sender`, `msg`, `text`
    }
  });

  return sock;
}

startBot().catch(console.error);
