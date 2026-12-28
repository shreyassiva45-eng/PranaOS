'use strict';

const fs = require('fs');
const path = require('path');
const tls = require('tls');
const net = require('net');

const DATA_DIR = path.join(__dirname, 'data');
const MAIL_FILE = path.join(DATA_DIR, 'mail.json');

const PROVIDERS = {
  gmail: {
    name: 'Gmail',
    imapHost: 'imap.gmail.com',
    imapPort: 993,
    smtpHost: 'smtp.gmail.com',
    smtpPort: 465,
    smtpSecure: true,
    appPassUrl: 'https://myaccount.google.com/apppasswords'
  },
  outlook: {
    name: 'Microsoft Outlook',
    imapHost: 'outlook.office365.com',
    imapPort: 993,
    smtpHost: 'smtp-mail.outlook.com',
    smtpPort: 587,
    smtpSecure: false,
    appPassUrl: 'https://account.microsoft.com/security'
  }
};

function createDefaultMailStore() {
  const now = Date.now();
  return {
    accounts: {
      gmail: { signedIn: false, email: '', mode: 'local', imapConnected: false },
      outlook: { signedIn: false, email: '', mode: 'local', imapConnected: false }
    },
    messages: {
      gmail: [
        {
          id: 'gm-1',
          folder: 'inbox',
          from: 'PranaOS Team <namaste@pranaos.in>',
          to: 'me',
          subject: 'Welcome to Gmail on PranaOS 1.0 (Vayu)!',
          body: 'Namaste!\n\nYour Gmail app now runs directly inside PranaOS with full Inbox, Compose, Reply, Search, and Starred support.\n\nWant to load your live Gmail messages too? Click "Switch Account" and enter a Google App Password to sync real emails over TLS (imap.gmail.com:993).\n\n— Team PranaOS (Made in India)',
          date: new Date(now - 1000 * 60 * 14).toISOString(),
          unread: true,
          starred: true
        },
        {
          id: 'gm-2',
          folder: 'inbox',
          from: 'Raspberry Pi Foundation <news@raspberrypi.com>',
          to: 'me',
          subject: 'Getting 60 FPS in Minecraft on Raspberry Pi 5 ARM64',
          body: 'Hi Maker,\n\nWith Mesa V3D Vulkan/OpenGL enabled and Prism Launcher + OpenJDK 21 ARM64, Raspberry Pi 5 runs Minecraft: Java Edition smoothly.\n\nTip: Install Fabric + Sodium inside Prism Launcher for best performance.',
          date: new Date(now - 1000 * 60 * 95).toISOString(),
          unread: true,
          starred: false
        },
        {
          id: 'gm-3',
          folder: 'inbox',
          from: 'Canva <hello@canva.com>',
          to: 'me',
          subject: 'Your Made-in-India poster design is ready to export',
          body: 'You can design posters, presentations, and thumbnails right inside PranaOS Canva Studio and save PNGs directly to internal Downloads.',
          date: new Date(now - 1000 * 60 * 60 * 5).toISOString(),
          unread: false,
          starred: false
        }
      ],
      outlook: [
        {
          id: 'ol-1',
          folder: 'inbox',
          from: 'Microsoft Outlook <welcome@outlook.com>',
          to: 'me',
          subject: 'Welcome to Microsoft Outlook on PranaOS',
          body: 'Hello!\n\nOutlook now runs natively right inside your PranaOS window with Focused Inbox, Reading Pane, Compose, Reply, Forward, and quick sync.\n\nClick "Switch Account" anytime to connect your live Outlook/Hotmail mailbox over TLS (outlook.office365.com:993).',
          date: new Date(now - 1000 * 60 * 22).toISOString(),
          unread: true,
          starred: true
        },
        {
          id: 'ol-2',
          folder: 'inbox',
          from: 'Prana Store <store@pranaos.in>',
          to: 'me',
          subject: 'Prana Store ARM64 Update — 12+ Apps Ready',
          body: 'Chromium, Canva, Minecraft: Java Edition, Outlook, Gmail, VS Code, VLC, and SuperTuxKart are all ready to install and launch on PranaOS.',
          date: new Date(now - 1000 * 60 * 140).toISOString(),
          unread: false,
          starred: false
        }
      ]
    }
  };
}

// Keep live IMAP credentials in memory only (never written to plaintext disk)
const liveCreds = {
  gmail: null,
  outlook: null
};

function loadMailStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(MAIL_FILE)) {
    const def = createDefaultMailStore();
    saveMailStore(def);
    return def;
  }
  try {
    const raw = JSON.parse(fs.readFileSync(MAIL_FILE, 'utf8'));
    const def = createDefaultMailStore();
    return {
      accounts: {
        gmail: { ...def.accounts.gmail, ...(raw.accounts && raw.accounts.gmail) },
        outlook: { ...def.accounts.outlook, ...(raw.accounts && raw.accounts.outlook) }
      },
      messages: {
        gmail: (raw.messages && raw.messages.gmail) || def.messages.gmail,
        outlook: (raw.messages && raw.messages.outlook) || def.messages.outlook
      }
    };
  } catch (_) {
    const def = createDefaultMailStore();
    saveMailStore(def);
    return def;
  }
}

function saveMailStore(store) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(MAIL_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function imapQuote(str) {
  return '"' + String(str || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
}

function decodeMimeWords(str) {
  return String(str || '').replace(/=\?([^?]+)\?([BQ])\?([^?]+)\?=/gi, (_, _cs, enc, text) => {
    try {
      if (enc.toUpperCase() === 'B') return Buffer.from(text, 'base64').toString('utf8');
      return text.replace(/_/g, ' ').replace(/=([0-9A-F]{2})/gi, (__, h) => String.fromCharCode(parseInt(h, 16)));
    } catch (_) {
      return text;
    }
  });
}

function fetchImapInbox(providerKey, email, password, limit = 15) {
  const cfg = PROVIDERS[providerKey];
  if (!cfg) return Promise.reject(new Error('Unknown mail provider'));

  return new Promise((resolve, reject) => {
    let buffer = '';
    let tagSeq = 0;
    let pending = null;
    let closed = false;

    const socket = tls.connect({ host: cfg.imapHost, port: cfg.imapPort, servername: cfg.imapHost, timeout: 12000 }, () => {});

    function fail(err) {
      if (closed) return;
      closed = true;
      try { socket.destroy(); } catch (_) {}
      reject(err);
    }

    socket.on('error', fail);
    socket.on('timeout', () => fail(new Error(`IMAP connection timed out (${cfg.imapHost})`)));

    function sendCmd(cmd) {
      return new Promise((res, rej) => {
        tagSeq += 1;
        const tag = `A${String(tagSeq).padStart(3, '0')}`;
        pending = { tag, res, rej, collected: '' };
        socket.write(`${tag} ${cmd}\r\n`);
      });
    }

    let greeted = false;
    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      if (!greeted) {
        const nl = buffer.indexOf('\r\n');
        if (nl >= 0) {
          greeted = true;
          buffer = buffer.slice(nl + 2);
          runSession().catch(fail);
        }
        return;
      }
      if (!pending) return;
      pending.collected += buffer;
      buffer = '';
      const re = new RegExp(`(^|\\r\\n)${pending.tag} (OK|NO|BAD)([^\\r\\n]*)\\r\\n`);
      const m = pending.collected.match(re);
      if (m) {
        const cur = pending;
        pending = null;
        if (m[2] === 'OK') cur.res(cur.collected);
        else cur.rej(new Error(`IMAP ${m[2]}: ${m[3].trim()}`));
      }
    });

    async function runSession() {
      await sendCmd(`LOGIN ${imapQuote(email)} ${imapQuote(password)}`);
      const sel = await sendCmd('SELECT INBOX');
      const existsMatch = sel.match(/\*\s+(\d+)\s+EXISTS/i);
      const total = existsMatch ? parseInt(existsMatch[1], 10) : 0;
      const items = [];
      if (total > 0) {
        const start = Math.max(1, total - limit + 1);
        const fetchRes = await sendCmd(`FETCH ${start}:${total} (FLAGS BODY.PEEK[HEADER.FIELDS (FROM TO SUBJECT DATE)] BODY.PEEK[TEXT]<0.1200>)`);
        const chunks = fetchRes.split(/\*\s+\d+\s+FETCH\s+\(/i).slice(1);
        for (let i = chunks.length - 1; i >= 0; i--) {
          const c = chunks[i];
          const fromM = c.match(/^From:\s*(.+)$/im);
          const toM = c.match(/^To:\s*(.+)$/im);
          const subjM = c.match(/^Subject:\s*(.+)$/im);
          const dateM = c.match(/^Date:\s*(.+)$/im);
          const textSplit = c.split(/BODY\[TEXT\]<0>\s*\{\d+\}\r\n/i);
          let snippet = textSplit[1] ? textSplit[1].replace(/\)\r\n[\s\S]*$/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
          if (!snippet) snippet = '(Open message in webmail to view rich HTML/attachments)';
          items.push({
            id: `imap-${providerKey}-${total - i}`,
            folder: 'inbox',
            from: decodeMimeWords(fromM ? fromM[1].trim() : 'Unknown Sender'),
            to: decodeMimeWords(toM ? toM[1].trim() : email),
            subject: decodeMimeWords(subjM ? subjM[1].trim() : '(No Subject)'),
            body: snippet.slice(0, 1000),
            date: dateM ? new Date(dateM[1].trim()).toISOString() : new Date().toISOString(),
            unread: !/\\Seen/i.test(c),
            starred: /\\Flagged/i.test(c),
            liveImap: true
          });
        }
      }
      try { await sendCmd('LOGOUT'); } catch (_) {}
      closed = true;
      socket.end();
      resolve(items);
    }
  });
}

function sendSmtpMail(providerKey, email, password, to, subject, body) {
  const cfg = PROVIDERS[providerKey];
  if (!cfg) return Promise.reject(new Error('Unknown provider'));
  if (!cfg.smtpSecure) {
    return Promise.reject(new Error('Real Outlook SMTP requires OAuth2/STARTTLS; message saved to BharatOS Sent folder.'));
  }
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host: cfg.smtpHost, port: cfg.smtpPort, servername: cfg.smtpHost, timeout: 12000 });
    let buf = '';
    let step = 0;
    let done = false;
    function finish(err) {
      if (done) return;
      done = true;
      try { socket.end(); } catch (_) {}
      if (err) reject(err); else resolve(true);
    }
    socket.on('error', finish);
    socket.on('timeout', () => finish(new Error('SMTP timeout')));
    socket.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      if (!buf.endsWith('\r\n')) return;
      const resp = buf.trim();
      buf = '';
      const code = parseInt(resp.slice(0, 3), 10);
      if (code >= 400) return finish(new Error(`SMTP error: ${resp}`));
      step += 1;
      if (step === 1) socket.write('EHLO bharatos.local\r\n');
      else if (step === 2) socket.write('AUTH LOGIN\r\n');
      else if (step === 3) socket.write(Buffer.from(email).toString('base64') + '\r\n');
      else if (step === 4) socket.write(Buffer.from(password).toString('base64') + '\r\n');
      else if (step === 5) socket.write(`MAIL FROM:<${email}>\r\n`);
      else if (step === 6) socket.write(`RCPT TO:<${to}>\r\n`);
      else if (step === 7) socket.write('DATA\r\n');
      else if (step === 8) {
        const mime = `From: ${email}\r\nTo: ${to}\r\nSubject: ${subject}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${body}\r\n.\r\n`;
        socket.write(mime);
      } else if (step === 9) {
        socket.write('QUIT\r\n');
        finish(null);
      }
    });
  });
}

module.exports = {
  PROVIDERS,
  liveCreds,
  loadMailStore,
  saveMailStore,
  fetchImapInbox,
  sendSmtpMail
};
