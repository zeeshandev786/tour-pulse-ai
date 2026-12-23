export type ShowingRequestInput = {
  listingAgentFirstName: string | null;
  agentName: string;
  brokerage: string | null;
  agentPhone: string | null;
  address: string;
  dateLabel: string; // e.g. "Sat, Oct 3"
  timeLabel: string | null; // e.g. "1:30–2:00 PM"; null when the tour isn't scheduled/optimized yet
};

export type ShowingRequestText = { sms: string; emailSubject: string; emailBody: string };

function whenClause(dateLabel: string, timeLabel: string | null): string {
  return timeLabel ? `on ${dateLabel} at ${timeLabel}` : `on ${dateLabel} (flexible on time)`;
}

function messageBody(input: ShowingRequestInput): string {
  const greeting = `Hi ${input.listingAgentFirstName ?? 'there'}`;
  const from = input.brokerage ? `this is ${input.agentName} with ${input.brokerage}` : `this is ${input.agentName}`;
  const when = whenClause(input.dateLabel, input.timeLabel);
  return `${greeting}, ${from}. I'd like to schedule a showing at ${input.address} ${when} for my buyer. Does that work? Thank you!`;
}

function signature(input: ShowingRequestInput): string {
  return [input.agentName, input.brokerage, input.agentPhone].filter(Boolean).join('\n');
}

export function buildShowingRequestText(input: ShowingRequestInput): ShowingRequestText {
  const body = messageBody(input);
  const when = input.timeLabel ? `${input.dateLabel}, ${input.timeLabel}` : `${input.dateLabel} (flexible on time)`;
  return {
    sms: body,
    emailSubject: `Showing request: ${input.address} – ${when}`,
    emailBody: `${body}\n\n${signature(input)}`,
  };
}

export function smsUrl(phone: string, body: string): string {
  return `sms:${phone}?&body=${encodeURIComponent(body)}`;
}

export function mailtoUrl(email: string, subject: string, body: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
