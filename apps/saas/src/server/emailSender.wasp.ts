import { type EmailSender } from "@wasp.sh/spec";

// Production sends through SMTP, so any provider works (Brevo, Mailgun, Postmark,
// Amazon SES, ...). Set SMTP_HOST, SMTP_PORT, SMTP_USERNAME and SMTP_PASSWORD in
// .env.server or the hosting environment.
//
// For local development run `EMAIL_PROVIDER=Dummy wasp start`: emails are then
// only printed to the server log (verification links included).
const useDummy = process.env.EMAIL_PROVIDER === "Dummy";

export const emailSender: EmailSender = {
  provider: useDummy ? "Dummy" : "SMTP",
  defaultFrom: {
    name: "globalNameSearch",
    // Must be an address your SMTP provider allows you to send from.
    email: process.env.EMAIL_FROM ?? "no-reply@example.com",
  },
};
