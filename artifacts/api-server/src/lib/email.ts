import { Resend } from "resend";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.EMAIL_FROM ?? "noreply@notifications.uniquehomecare.co.uk";

export interface EmailDelivery {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
}

export type EmailSender = (
  delivery: EmailDelivery,
  options?: { idempotencyKey?: string },
) => Promise<{ error?: unknown }>;

let emailSenderForTesting: EmailSender | undefined;

export function setEmailSenderForTesting(sender: EmailSender | undefined): void {
  emailSenderForTesting = sender;
}

function getEmailSender(): EmailSender | null {
  if (emailSenderForTesting) {
    return emailSenderForTesting;
  }
  if (!RESEND_API_KEY) {
    return null;
  }
  const resend = new Resend(RESEND_API_KEY);
  return (delivery, options) => resend.emails.send(delivery, options);
}

export interface EmailParams {
  toEmail: string;
  subject: string;
  html: string;
  text: string;
  context?: Record<string, unknown>;
  idempotencyKey?: string;
}

export type EmailSendResult =
  | { status: "sent" | "skipped" }
  | { status: "retryable_failure" | "permanent_failure"; error: string };

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Unknown email provider error";
}

function classifyEmailError(error: unknown): "retryable_failure" | "permanent_failure" {
  if (!error || typeof error !== "object") return "retryable_failure";
  const value = error as { statusCode?: unknown; status?: unknown };
  const status = typeof value.statusCode === "number"
    ? value.statusCode
    : typeof value.status === "number" ? value.status : undefined;
  if (status === undefined) return "retryable_failure";
  return status === 408 || status === 425 || status === 429 || status >= 500
    ? "retryable_failure"
    : "permanent_failure";
}

export async function sendEmail(params: EmailParams): Promise<EmailSendResult> {
  const send = getEmailSender();
  if (!send) {
    logger.warn("RESEND_API_KEY is not set — skipping email notification");
    return { status: "permanent_failure", error: "RESEND_API_KEY is not set" };
  }

  const { toEmail, subject, html, text, context, idempotencyKey } = params;

  try {
    const [recipient] = await db
      .select({ emailNotifications: usersTable.emailNotifications })
      .from(usersTable)
      .where(eq(usersTable.email, toEmail))
      .limit(1);

    if (recipient?.emailNotifications === false) {
      logger.info(
        { toEmail, subject, ...context },
        "Skipping email because the recipient has disabled email notifications",
      );
      return { status: "skipped" };
    }

    const { error } = await send(
      {
        from: FROM_EMAIL,
        to: toEmail,
        subject,
        html,
        text,
      },
      idempotencyKey ? { idempotencyKey } : undefined,
    );

    if (error) {
      logger.error({ error, toEmail, subject, ...context }, "Failed to send email via Resend");
      return { status: classifyEmailError(error), error: errorMessage(error) };
    } else {
      logger.info({ toEmail, subject, ...context }, "Email sent");
      return { status: "sent" };
    }
  } catch (err) {
    logger.error({ err, toEmail, subject, ...context }, "Exception while sending email");
    return { status: classifyEmailError(err), error: errorMessage(err) };
  }
}

export interface AssignmentEmailParams {
  toEmail: string;
  toName: string;
  clientName: string;
  appUrl: string;
}

export async function sendClientAssignmentEmail(params: AssignmentEmailParams): Promise<void> {
  const { toEmail, toName, clientName, appUrl } = params;

  const subject = `New client assignment: ${clientName}`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
          <tr>
            <td style="background-color:#1d4ed8;padding:24px 32px;">
              <p style="margin:0;color:#ffffff;font-size:18px;font-weight:bold;">Unique Homecare Training</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:16px;color:#111827;">Hi ${toName},</p>
              <p style="margin:0 0 16px;font-size:16px;color:#374151;">
                You have been assigned to care for <strong>${clientName}</strong>.
                Please complete the required training before your first visit.
              </p>
              <p style="margin:0 0 24px;font-size:16px;color:#374151;">
                Log in to the training portal to view your assigned courses and get started.
              </p>
              <a href="${appUrl}"
                 style="display:inline-block;background-color:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;font-size:15px;font-weight:bold;">
                Go to Training Portal
              </a>
              <p style="margin:32px 0 0;font-size:13px;color:#6b7280;">
                This is an automated notification from your training management system.
                If you believe this was sent in error, please contact your manager.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  const text = `Hi ${toName},\n\nYou have been assigned to care for ${clientName}. Please complete the required training before your first visit.\n\nLog in to the training portal to get started: ${appUrl}\n\nThis is an automated notification from your training management system.`;

  await sendEmail({
    toEmail,
    subject,
    html,
    text,
    context: { notificationType: "client_assignment", clientName },
  });
}

export interface AnnouncementEmailParams {
  toEmail: string;
  toName: string;
  title: string;
  message: string;
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character,
  );
}

export async function sendAnnouncementEmail(params: AnnouncementEmailParams): Promise<void> {
  const { toEmail, toName, title, message } = params;
  const escapedName = escapeHtml(toName);
  const escapedTitle = escapeHtml(title);
  const escapedMessage = escapeHtml(message).replace(/\r?\n/g, "<br />");

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapedTitle}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
          <tr>
            <td style="background-color:#1d4ed8;padding:24px 32px;">
              <p style="margin:0;color:#ffffff;font-size:18px;font-weight:bold;">Unique Homecare Training</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:16px;color:#111827;">Hi ${escapedName},</p>
              <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#111827;">${escapedTitle}</h1>
              <p style="margin:0;font-size:16px;line-height:1.5;color:#374151;">${escapedMessage}</p>
              <p style="margin:32px 0 0;font-size:13px;color:#6b7280;">
                This is an automated notification from your training management system.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  const text = `Hi ${toName},\n\n${title}\n\n${message}\n\nThis is an automated notification from your training management system.`;

  await sendEmail({
    toEmail,
    subject: title,
    html,
    text,
    context: { notificationType: "announcement", title },
  });
}

export interface TrainingExpiryEmailParams {
  userId: number;
  toEmail: string;
  toName: string;
  title: string;
  message: string;
  actionUrl: string;
  idempotencyKey: string;
}

export async function sendTrainingExpiryEmail(
  params: TrainingExpiryEmailParams,
): Promise<EmailSendResult> {
  const { toEmail, toName, title, message, actionUrl, idempotencyKey } = params;
  const escapedName = escapeHtml(toName);
  const escapedTitle = escapeHtml(title);
  const escapedMessage = escapeHtml(message);
  const escapedActionUrl = escapeHtml(actionUrl);
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapedTitle}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background-color:#1d4ed8;padding:24px 32px;">
              <p style="margin:0;color:#ffffff;font-size:18px;font-weight:bold;">Unique Homecare Training</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:16px;color:#111827;">Hi ${escapedName},</p>
              <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#111827;">${escapedTitle}</h1>
              <p style="margin:0;font-size:16px;line-height:1.5;color:#374151;">${escapedMessage}</p>
              <p style="margin:24px 0 0;">
                <a href="${escapedActionUrl}" style="display:inline-block;background-color:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;font-size:15px;font-weight:bold;">
                  Review training record
                </a>
              </p>
              <p style="margin:32px 0 0;font-size:13px;color:#6b7280;">
                This is an automated notification from your training management system.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
  const text = `Hi ${toName},\n\n${title}\n\n${message}\n\nReview this training record: ${actionUrl}\n\nThis is an automated notification from your training management system.`;

  return sendEmail({
    toEmail,
    subject: title,
    html,
    text,
    context: { notificationType: "training_expiry", title },
    idempotencyKey,
  });
}
