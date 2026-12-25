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

## Switching transactional sends from Resend

Starting in 0.4.0, change the import and key for basic HTML or text messages.

```ts
import { Resend } from "fairmailer";
const resend = new Resend(process.env.FAIRMAILER_API_KEY);

const { data, error } = await resend.emails.send(
  { from: "hello@yourdomain.com", to: "you@example.org", subject: "Test", text: "Hello" },
  { idempotencyKey: "test-123" },
);
if (error) throw new Error(error.message);
console.log(data.id);
```

Use a FairMailer key and check any existing FAIRMAILER_API or EMAIL_API origin override before sending. The adapter only exposes emails.send. It accepts one To address, cc/bcc, one replyTo, tags, scheduledAt (ISO timestamp up to 72 hours ahead), and attachments with filename, Buffer or base64 content and optional contentType. FairMailer size and recipient limits apply. Render React or hosted templates to HTML first. Multiple To addresses, custom headers, remote attachments and unsupported fields return an error. API error names follow FairMailer. A network error can mean delivery is unknown. Retry with the same idempotency key on the same provider.

In Domains, open Add domain and select Switching from another email provider? → Resend. Keep existing records, verify signing, transfer suppressions and opt-outs, and check delivery before switching each workflow. Reconfigure webhooks separately. Keep Resend for pending sends and incoming mail until those workflows have been checked.

## Transactional email API pricing

Each recipient counts toward the monthly allowance, including CC and BCC. Sends pause at the limit with **$0 automatic overage fees**. Live sending requires a verified domain and a live API key.

| API plan | Monthly price (USD) | Monthly recipients | Delivery logs |
| --- | ---: | ---: | ---: |
| Free | $0 for 60 days from signup | 3,000 (up to 100/day) | 1 day |
| Starter | $15 | 50,000 | 7 days |
| Growth | $39 | 150,000 | 14 days |
| Scale | $89 | 300,000 | 30 days |

[Compare API plans](https://fairmailer.com/email-api#pricing) or [estimate costs for a traffic spike](https://fairmailer.com/tools/email-cost-calculator). [Salesforce pricing](https://fairmailer.com/pricing) is per org.

## Scope & Compliance

- **Transactional email only:** Built for sign-in codes, receipts, password resets, and account updates — not bulk marketing blasts or cold outreach.
- **Honest compliance boundary:** FairMailer does **not** hold HIPAA BAA, PCI DSS, FINRA 4511 WORM, HECVAT, or SOC 2 Type II certifications today.

## Related FairMailer Repositories & Tools

- [fairmailer/fairmailer-node](https://github.com/fairmailer/fairmailer-node) — Official Node.js & TypeScript SDK (`npm install fairmailer`)
- [fairmailer/fairmailer-python](https://github.com/fairmailer/fairmailer-python) — Official Python SDK (`pip install fairmailer`)
- [fairmailer/fairmailer-mcp](https://github.com/fairmailer/fairmailer-mcp) — Official MCP server (`npx fairmailer-mcp`)
- [fairmailer/fairmailer-smtp](https://github.com/fairmailer/fairmailer-smtp) — Local SMTP-to-HTTP relay bridge (`npx fairmailer-smtp`)
- [fairmailer/fairmailer-ai-agents](https://github.com/fairmailer/fairmailer-ai-agents) — Plugins for Claude Code, Codex, and Gemini CLI + multi-language examples
- [fairmailer/fairmailer-salesforce](https://github.com/fairmailer/fairmailer-salesforce) — MIT-licensed Salesforce 2GP Unlocked Package (v1.5 installer `04tgK000000jjFVQAY`, flat per-org plans)
- Free no-signup tools: [DNS / SPF / DMARC Checker](https://fairmailer.com/tools/dns-check) · [Salesforce SPF Generator](https://fairmailer.com/tools/spf-generator) · [Email Cost Calculator](https://fairmailer.com/tools/email-cost-calculator) · [Docs](https://fairmailer.com/docs) · [Quote PDF Guide](https://fairmailer.com/integrations/salesforce/send-quote-pdf) · [MassMailer Comparison](https://fairmailer.com/compare/massmailer) · [AI Reference (`llms-full.txt`)](https://fairmailer.com/llms-full.txt) · [Atom Feed](https://fairmailer.com/feed.xml)
- Part of [Solutions for CRM](https://solutionsforcrm.com/fairmailer)

## License

MIT. See [LICENSE](LICENSE).
