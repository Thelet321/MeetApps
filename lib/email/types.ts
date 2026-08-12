export interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

export interface EmailProvider {
  name: "console" | "resend";
  send(params: SendEmailParams): Promise<void>;
}
