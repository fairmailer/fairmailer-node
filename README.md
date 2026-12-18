# fairmailer

Official zero-dependency Node.js & TypeScript SDK for the [FairMailer](https://fairmailer.com) transactional email API (Node 20.3+).

## Quickstart

```ts
import { FairMailer } from "fairmailer";

const mail = new FairMailer(process.env.FAIRMAILER_API_KEY);

const sent = await mail.emails.send(
  {
    from: "Receipts <orders@yourdomain.com>",
    to: ["customer@example.com"],
    cc: ["accounting@yourdomain.com"],
    subject: "Receipt #42",
    text: "Thanks for your order.",
    tags: { type: "receipt", env: "prod" },
    attachments: [
      {
        filename: "receipt-42.pdf",
        content: Buffer.from("%PDF-1.4 ..."),
        content_type: "application/pdf",
      },
    ],
  },
  { idempotencyKey: "receipt-42" },
);

console.log(sent.id, sent.status);
```

## Hosted templates, batch & suppressions

```ts
await mail.templates.create({
  id: "welcome",
  name: "Welcome",
  subject: "Welcome to {{app_name}}, {{name}}",
  html: "<p>Hi {{name}}, welcome aboard!</p>",
});

await mail.emails.send({
  from: "App <hello@yourdomain.com>",
  to: "user@example.com",
  template_id: "welcome",
  variables: { app_name: "Acme", name: "Alex" },
});

await mail.emails.sendBatch([
  { from: "hello@yourdomain.com", to: "a@example.com", subject: "Hi A", text: "A" },
  { from: "hello@yourdomain.com", to: "b@example.com", subject: "Hi B", text: "B" },
]);

await mail.suppressions.add("bounce@example.com", "manual");
await mail.suppressions.remove("bounce@example.com");
```

## Verify webhooks

```ts
import { verifyWebhook } from "fairmailer";

const valid = verifyWebhook(process.env.WEBHOOK_SECRET!, req.headers, rawBody);
```

## Pricing & Hard Spend Caps

FairMailer enforces hard monthly send caps with **$0 automatic overage fees** (sending pauses at your plan cap instead of generating surprise bills):

| Plan | Price | Monthly Allowance | Delivery Logs |
| --- | --- | --- | --- |
| **Free** | $0/mo | 1,000 live emails/mo (50/day after DNS verification) | 14 days |
| **Indie** | $5/mo | 15,000 emails/mo | 30 days |
| **Startup** | $10/mo | 35,000 emails/mo | 30 days |
| **Growth** | $25/mo | 80,000 emails/mo | 30 days |
| **Enterprise** | $69/mo | 200,000 emails/mo | 30 days |

## Scope & Compliance

- **Transactional email only:** Built for sign-in codes, receipts, password resets, and account updates — not bulk marketing blasts or cold outreach.
- **Honest compliance boundary:** FairMailer does **not** hold HIPAA BAA, PCI DSS, or SOC 2 Type II certifications today.

## Related FairMailer Repositories & Tools

- [fairmailer/fairmailer-node](https://github.com/fairmailer/fairmailer-node) — Official Node.js & TypeScript SDK (`npm install fairmailer`)
- [fairmailer/fairmailer-python](https://github.com/fairmailer/fairmailer-python) — Official Python SDK (`pip install fairmailer`)
- [fairmailer/fairmailer-mcp](https://github.com/fairmailer/fairmailer-mcp) — Official MCP server (`npx fairmailer-mcp`)
- [fairmailer/fairmailer-smtp](https://github.com/fairmailer/fairmailer-smtp) — Local SMTP-to-HTTP relay bridge (`npx fairmailer-smtp`)
- [fairmailer/fairmailer-ai-agents](https://github.com/fairmailer/fairmailer-ai-agents) — Plugins for Claude Code, Codex, and Gemini CLI + multi-language examples
- [fairmailer/fairmailer-salesforce](https://github.com/fairmailer/fairmailer-salesforce) — Free open-source Salesforce 2GP Unlocked Package (`04tgK000000gbCrQAI`)
- Free no-signup tools: [DNS / SPF / DMARC Checker](https://fairmailer.com/tools/dns-check) · [Salesforce SPF Generator](https://fairmailer.com/tools/spf-generator) · [Docs](https://fairmailer.com/docs)

## License

MIT. See [LICENSE](LICENSE).
