// Smoke-test the chat handler in-process. Requires AI_GATEWAY_API_KEY.
// Run: node --env-file=.env.local scripts/test-chat.mjs
import handler from "../api/chat.js";

if (!process.env.AI_GATEWAY_API_KEY) {
  console.error(
    "! AI_GATEWAY_API_KEY not set. Set it in .env.local and re-run with:"
  );
  console.error("  node --env-file=.env.local scripts/test-chat.mjs");
  console.error(
    "  Get a key at https://vercel.com/[team]/~/ai-gateway/api-keys"
  );
  process.exit(1);
}

const req = new Request("http://localhost/api/chat", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    messages: [
      {
        id: "1",
        role: "user",
        parts: [
          { type: "text", text: "Which stations currently have elevator outages?" },
        ],
      },
    ],
  }),
});

const res = await handler(req);
console.log("status:", res.status);
console.log("content-type:", res.headers.get("content-type"));
console.log("---stream---");

const reader = res.body.getReader();
const decoder = new TextDecoder();
while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  process.stdout.write(decoder.decode(value));
}
console.log("\n---end---");
