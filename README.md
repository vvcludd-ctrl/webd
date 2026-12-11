# AzusaAI
Butuh Node.js 18+. Tanpa npm install.

    node server.js            # lalu buka http://localhost:3000
    node server.js --prompt   # cek isi system prompt

- System prompt: edit file `prompt.txt` (teks biasa, isi bebas, berlaku tanpa restart).
- API key dan model: bagian atas `server.js`.
- Di hosting (Render, Railway, VPS, Replit, dll): start command `node server.js`. Port otomatis dari variabel PORT hosting, default 3000.
