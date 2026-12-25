export type Attachment = {
  filename: string;
  /** Base64 string or Buffer (automatically base64-encoded by the SDK). */
  content: string | Buffer;
  content_type?: string;
};

export type Message = {
  from: string;
  to: string | [string];
  cc?: string | string[];
  bcc?: string | string[];
  subject?: string;
  html?: string;
  text?: string;
  /** Hosted template slug created via /dashboard/templates or POST /v1/templates. */
  template_id?: string;
  /** Key-value map substituted into {{variable}} placeholders. */
  variables?: Record<string, string | number | boolean>;
  reply_to?: string;
  tags?: Record<string, string> | { name: string; value: string }[];
  attachments?: Attachment[];
  /** Unix timestamp (seconds) or ISO-8601 string, up to 72 hours ahead. */
  scheduled_at?: string | number;
};

export type EmailTemplate = {
  id: string;
  name: string;
  subject: string;
  html?: string;
  text?: string;
  variables: string[];
  created: number;
  updated: number;
};

export type Suppression = {
  recipient: string;
  reason: "manual" | "bounced" | "complained";
  created: number;
};

export type Result = {
  id: string;
  status: string;
  from?: string;
  to?: string;
  cc?: string[];
  bcc?: string[];
  subject?: string;
  tags?: Record<string, string>;
  attachments?: { filename: string; content_type: string; size: number }[];
  mode?: "mock" | "internal" | "live" | "onboarding";
  created?: number;
};

export class FairMailer {
  constructor(key?: string, origin?: string);
  emails: {
    send(
      body: Message,
      options?: {
        signal?: AbortSignal;
        idempotencyKey?: string;
        timeout?: number;
      },
    ): Promise<Result>;
    sendBatch(
      messages: Message[],
      options?: {
        signal?: AbortSignal;
        idempotencyKey?: string;
        timeout?: number;
      },
    ): Promise<{ data: Result[] }>;
    get(id: string): Promise<Result>;
    list(filter?: {
      after?: string;
      status?: string;
      to?: string;
      tag?: string;
    }): Promise<{ data: Result[]; after: string | null }>;
    events(id: string): Promise<{
      data: { status: string; reason?: string; created: number }[];
    }>;
  };
  templates: {
    list(): Promise<{ data: EmailTemplate[] }>;
    get(id: string): Promise<EmailTemplate>;
    create(body: {
      id?: string;
      name: string;
      subject: string;
      html?: string;
      text?: string;
    }): Promise<EmailTemplate>;
    update(
      id: string,
      body: {
        name?: string;
        subject?: string;
        html?: string;
        text?: string;
      },
    ): Promise<EmailTemplate>;
    delete(id: string): Promise<{ deleted: boolean; id: string }>;
  };
  suppressions: {
    list(): Promise<{ data: Suppression[] }>;
    add(
      email: string,
      reason?: "manual" | "bounced" | "complained",
    ): Promise<Suppression>;
    remove(email: string): Promise<{ removed: boolean; recipient: string }>;
  };
  usage(): Promise<{
    plan: string;
    limit: number;
    consumed: number;
    reserved: number;
    remaining: number;
    end: number;
  }>;
}

export { FairMailer as CheapEmail };
export default FairMailer;

export class EmailError extends Error {
  status: number;
  code?: string;
  requestId?: string;
  /** Seconds to wait, on a 429. */
  retryAfter?: number;
}

export function verifyWebhook(
  secret: string,
  headers: Record<string, string>,
  body: string,
): boolean;

/** Compatibility client for transactional Resend emails.send calls only. */
export class Resend {
  constructor(key?: string, origin?: string);
  emails: {
    send(
      body: Pick<Message, "from" | "cc" | "bcc" | "text" | "html" | "tags"> & {
        subject: string;
        to: string | string[];
        replyTo?: string | string[];
        scheduledAt?: string;
        attachments?: (Pick<Attachment, "filename" | "content"> & {
          contentType?: string;
        })[];
      },
      options?: Parameters<FairMailer["emails"]["send"]>[1],
    ): Promise<
      | { data: { id: string }; error: null }
      | {
          data: null;
          error: { name: string; message: string; statusCode: number | null };
        }
    >;
  };
}
