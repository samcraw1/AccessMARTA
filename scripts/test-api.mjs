// Smoke-test the advisories serverless handler by invoking it in-process.
import handler from "../api/advisories.js";

function mockRes() {
  const headers = {};
  return {
    statusCode: null,
    headers,
    setHeader(k, v) {
      headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      console.log("status:", this.statusCode);
      console.log("headers:", headers);
      console.log("body:");
      console.log(JSON.stringify(body, null, 2));
    },
  };
}

await handler({}, mockRes());
