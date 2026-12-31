// Outbound email through Brevo SMTP. Sender address is a verified
// Brevo sender; without a custom domain Brevo rewrites the From
// domain to brevosend.com, which carries valid SPF/DKIM.

import nodemailer from "nodemailer";

// Shared SMTP transporter, created once per server process.
const transporter = nodemailer.createTransport({
  host: "smtp-relay.brevo.com",
  port: 587,
  auth: {
    user: process.env.BREVO_SMTP_LOGIN,
    pass: process.env.BREVO_SMTP_KEY,
  },
});

//  Send one email. Throws on failure so callers can surface errors.
export async function sendEmail(options: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  fromName?: string;
}) {
  const fromName = options.fromName ?? "Extended Family Dinner";
  await transporter.sendMail({
    from: `"${fromName}" <${process.env.EMAIL_FROM}>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
    replyTo: options.replyTo,
  });
}
