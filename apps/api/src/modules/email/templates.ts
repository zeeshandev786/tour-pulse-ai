export type EmailContent = { subject: string; html: string; text: string };

export const templates = {
  passwordReset({ name, url }: { name: string; url: string }): EmailContent {
    return {
      subject: 'Reset your TourPulse password',
      text: `Hi ${name},\n\nUse this link to reset your TourPulse password:\n${url}\n\nThis link expires in 1 hour. If you didn't request this, you can ignore this email.`,
      html: `<p>Hi ${name},</p><p>Use this link to reset your TourPulse password:</p><p><a href="${url}">${url}</a></p><p>This link expires in 1 hour. If you didn't request this, you can ignore this email.</p>`,
    };
  },
};
