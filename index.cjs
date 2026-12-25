const { createHmac, timingSafeEqual, randomUUID } = require("node:crypto");

class EmailError extends Error {
  constructor(status, body) {
    super(body.error?.message ?? "API request failed");
    this.status = status;
    this.code = body.error?.code;
    this.requestId = body.error?.request_id;
  }
}

function normalizeBody(body) {
  if (!body || !Array.isArray(body.attachments)) return body;
  return {
    ...body,
    attachments: body.attachments.map((att) =>
      att && Buffer.isBuffer(att.content)
        ? { ...att, content: att.content.toString("base64") }
        : att,
    ),
  };
}

class FairMailer {
  constructor(
    key = process.env.FAIRMAILER_API_KEY || process.env.EMAIL_KEY,
    origin = process.env.FAIRMAILER_API ||
      process.env.EMAIL_API ||
      "https://fairmailer.com",
  ) {
    if (!origin || !key)
      throw Error("Set FAIRMAILER_API_KEY and provide an API key");
    this.origin = origin.replace(/\/$/, "");
    this.key = key;
    this.emails = {
      send: (body, options = {}) =>
        this.request("emails", normalizeBody(body), options),
      sendBatch: (messages, options = {}) =>
        this.request(
          "emails/batch",
          Array.isArray(messages) ? messages.map(normalizeBody) : messages,
          options,
        ),
      get: (id) => this.request("emails/" + encodeURIComponent(id)),
      list: ({ after, status, to, tag } = {}) => {
        const query = new URLSearchParams(
          Object.entries({ after, status, to, tag }).filter(([, v]) => v),
        ).toString();
        return this.request("emails" + (query ? "?" + query : ""));
      },
      events: (id) =>
        this.request("emails/" + encodeURIComponent(id) + "/events"),
    };
    this.templates = {
      list: () => this.request("templates"),
      get: (id) => this.request("templates/" + encodeURIComponent(id)),
      create: (body, options = {}) =>
        this.request("templates", body, { ...options, method: "POST" }),
      update: (id, body, options = {}) =>
        this.request("templates/" + encodeURIComponent(id), body, {
          ...options,
          method: "PATCH",
        }),
      delete: (id, options = {}) =>
        this.request("templates/" + encodeURIComponent(id), undefined, {
          ...options,
          method: "DELETE",
        }),
    };
    this.suppressions = {
      list: () => this.request("suppressions"),
      add: (email, reason = "manual", options = {}) =>
        this.request(
          "suppressions",
          { email, reason },
          { ...options, method: "POST" },
        ),
      remove: (email, options = {}) =>
        this.request("suppressions/" + encodeURIComponent(email), undefined, {
          ...options,
          method: "DELETE",
        }),
    };
    this.usage = () => this.request("usage");
  }
  async request(
    path,
    body,
    { idempotencyKey = randomUUID(), signal, timeout = 10000, method } = {},
  ) {
    const httpMethod = method || (body ? "POST" : "GET");
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const deadline = AbortSignal.timeout(timeout);
        const res = await fetch(this.origin + "/v1/" + path, {
          method: httpMethod,
          redirect: "error",
          headers: {
            authorization: "Bearer " + this.key,
            "Content-Type": "application/json",
            "Idempotency-Key": idempotencyKey,
          },
          body: body ? JSON.stringify(body) : undefined,
          signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
        });
        const data = await res.json();
        if (!res.ok) {
          const error = new EmailError(res.status, data);
          const after = Number(res.headers.get("retry-after"));
          if (after) error.retryAfter = after;
          throw error;
        }
        return data;
      } catch (e) {
        // Network failures, 5xx and short rate limits are safe to retry with
        // the same idempotency key. A daily limit is not worth waiting for.
        const retryable =
          !(e instanceof EmailError) ||
          e.status >= 500 ||
          (e.status === 429 && e.retryAfter <= 5);
        if (signal?.aborted || attempt === 2 || !retryable) throw e;
        const wait = e.retryAfter ? e.retryAfter * 1000 : 200 * 2 ** attempt;
        await new Promise((r) => setTimeout(r, wait));
      }
    }
  }
}

// Deliberately opt-in. Native FairMailer methods still throw and return Result.
function resendMessage(input) {
  const fields = [
    "from",
    "to",
    "cc",
    "bcc",
    "subject",
    "text",
    "html",
    "tags",
    "replyTo",
    "scheduledAt",
    "attachments",
  ];
  const unsupported = Object.keys(input).find(
    (key) => input[key] !== undefined && !fields.includes(key),
  );
  if (unsupported) throw new TypeError("Unsupported field: " + unsupported);
  const { replyTo, scheduledAt, attachments, ...message } = input;
  for (const [name, value] of [
    ["to", message.to],
    ["replyTo", replyTo],
  ]) {
    if (Array.isArray(value) && value.length !== 1)
      throw new TypeError(name + " needs exactly one address");
  }
  message.reply_to = Array.isArray(replyTo) ? replyTo[0] : replyTo;
  message.scheduled_at = scheduledAt;
  message.attachments = attachments?.map((item) => {
    if (
      Object.keys(item).some(
        (key) =>
          item[key] !== undefined &&
          !["filename", "content", "contentType"].includes(key),
      )
    )
      throw new TypeError(
        "Only inline file bytes and a filename are supported",
      );
    return {
      filename: item.filename,
      content: item.content,
      content_type: item.contentType,
    };
  });
  return message;
}

class Resend {
  constructor(key = process.env.FAIRMAILER_API_KEY, origin) {
    if (!key) throw new Error("Set FAIRMAILER_API_KEY");
    const client = new FairMailer(key, origin);
    this.emails = {
      send: async (input, options = {}) => {
        try {
          if (
            Object.keys(options).some(
              (k) => !["idempotencyKey", "signal", "timeout"].includes(k),
            )
          )
            throw new TypeError("Unsupported send options");
          const { id } = await client.emails.send(
            resendMessage(input),
            options,
          );
          return { data: { id }, error: null };
        } catch (err) {
          const api = err instanceof EmailError;
          return {
            data: null,
            error: {
              name: api ? err.code || "api_error" : "application_error",
              message: err.message,
              statusCode: api ? err.status : null,
            },
          };
        }
      },
    };
  }
}

function verifyWebhook(secret, headers, body) {
  const ts = headers["webhook-timestamp"],
    id = headers["webhook-id"];
  if (
    !id ||
    !/^\d+$/.test(ts) ||
    Math.abs(Date.now() / 1000 - Number(ts)) > 300
  )
    return false;
  const hash = createHmac("sha256", secret)
    .update(id + "." + ts + ".")
    .update(body)
    .digest();
  const sig = Buffer.from(headers["webhook-signature"] ?? "", "hex");
  return sig.length === hash.length && timingSafeEqual(hash, sig);
}

module.exports = {
  Resend,
  FairMailer,
  CheapEmail: FairMailer,
  EmailError,
  verifyWebhook,
};
