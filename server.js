// ============================================================
//  WhatsApp Proxy Server
//  ESP32 sends HTTP → this server forwards to Meta via HTTPS
//  Deploy free on Railway.app or Render.com
// ============================================================

const https = require("https");
const http  = require("http");

const PORT         = process.env.PORT || 3000;
const ACCESS_TOKEN = "EAAZBQTWRpWOABQx1DJPAKptvawLyM0qTbn8TrfA5LLoXVgu3wxzRvxdrEovZAbwnKtz11nWXdk24uVoC8CMYhBC0n4tXuRuUqqGmidiMo54tEPFmFm40kvTKVVlL0ZAbhSEMl1wuPZCmcldgshuwWnrzQ35MDlB56oV1ZCMZBaQdAo3INGX3CRKgq0WoQTXEd0qCuLXIvZBTABjhm2ZBKAJdRHzD40IcKYKf1aLUwnvV4D0SvVmoXSsddE2Y6DxYma1RvEeaZCvtkkcvZBFf28mFZBBwJeU";
const PHONE_ID     = "954716641068789";

const server = http.createServer((req, res) => {

    // Health check — visit your URL in browser to confirm it's alive
    if (req.method === "GET" && req.url === "/") {
        res.writeHead(200);
        res.end("WhatsApp Proxy is running!");
        return;
    }

    // Only accept POST to /send
    if (req.method !== "POST" || req.url !== "/send") {
        res.writeHead(404);
        res.end("Not found");
        return;
    }

    // Read body from ESP
    let body = "";
    req.on("data", chunk => body += chunk);
    req.on("end", () => {
        console.log("Received from ESP:", body);

        // Parse the 'to' and 'message' from ESP
        let to, message;
        try {
            const parsed = JSON.parse(body);
            to      = parsed.to;
            message = parsed.message;
        } catch (e) {
            res.writeHead(400);
            res.end("Bad JSON");
            return;
        }

        // Build Meta API payload
        const metaPayload = JSON.stringify({
            messaging_product: "whatsapp",
            to:                to,
            type:              "template",
            template: {
                name:     "hello_world",
                language: { code: "en_US" }
            }
            // ── Switch to free text after recipient replies ──
            // type: "text",
            // text: { body: message }
        });

        // Forward to Meta via TLS 1.2
        const options = {
            hostname: "graph.facebook.com",
            port:     443,
            path:     `/v22.0/${PHONE_ID}/messages`,
            method:   "POST",
            headers: {
                "Content-Type":   "application/json",
                "Authorization":  `Bearer ${ACCESS_TOKEN}`,
                "Content-Length": Buffer.byteLength(metaPayload)
            },
            minVersion: "TLSv1.2"  // Force TLS 1.2
        };

        const metaReq = https.request(options, metaRes => {
            let metaBody = "";
            metaRes.on("data", chunk => metaBody += chunk);
            metaRes.on("end", () => {
                console.log("Meta response:", metaRes.statusCode, metaBody);
                res.writeHead(metaRes.statusCode);
                res.end(metaBody);
            });
        });

        metaReq.on("error", err => {
            console.error("Meta request error:", err);
            res.writeHead(500);
            res.end("Proxy error: " + err.message);
        });

        metaReq.write(metaPayload);
        metaReq.end();
    });
});

server.listen(PORT, () => {
    console.log(`Proxy running on port ${PORT}`);
});