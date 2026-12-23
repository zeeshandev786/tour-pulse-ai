import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import type { Env } from '../../config/env.js';
import { createLogger } from '../../lib/logger.js';

const logger = createLogger('Email');

export type EmailMessage = { to: string; subject: string; html: string; text: string };
export interface EmailService {
  send(msg: EmailMessage): Promise<void>;
}

class ConsoleEmailService implements EmailService {
  async send(msg: EmailMessage): Promise<void> {
    logger.info(`Email (console provider) to ${msg.to}: ${msg.subject}`);
    // eslint-disable-next-line no-console
    console.log(`\n--- Email to ${msg.to} ---\nSubject: ${msg.subject}\n\n${msg.text}\n---\n`);
  }
}

class ResendEmailService implements EmailService {
  private client: Resend;
  constructor(
    apiKey: string,
    private from: string,
  ) {
    this.client = new Resend(apiKey);
  }
  async send(msg: EmailMessage): Promise<void> {
    await this.client.emails.send({ from: this.from, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text });
  }
}

class SmtpEmailService implements EmailService {
  private transporter: nodemailer.Transporter;
  constructor(
    smtpUrl: string,
    private from: string,
  ) {
    this.transporter = nodemailer.createTransport(smtpUrl);
  }
  async send(msg: EmailMessage): Promise<void> {
    await this.transporter.sendMail({ from: this.from, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text });
  }
}

export function createEmailService(env: Env): EmailService {
  if (env.EMAIL_PROVIDER === 'resend') return new ResendEmailService(env.RESEND_API_KEY!, env.EMAIL_FROM);
  if (env.EMAIL_PROVIDER === 'smtp') return new SmtpEmailService(env.SMTP_URL!, env.EMAIL_FROM);
  return new ConsoleEmailService();
}
