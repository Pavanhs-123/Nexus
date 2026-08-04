import { User } from "@prisma/client";

export interface EmailParams {
  to: string;
  subject: string;
  html: string;
}

export interface IEmailProvider {
  sendEmail(params: EmailParams): Promise<boolean>;
}

// Console fallback for testing & local development
export class ConsoleEmailProvider implements IEmailProvider {
  async sendEmail(params: EmailParams): Promise<boolean> {
    console.log("=========================================");
    console.log(`[EMAIL SEND] To: ${params.to}`);
    console.log(`[EMAIL SEND] Subject: ${params.subject}`);
    console.log(`[EMAIL SEND] Content:`);
    console.log(params.html);
    console.log("=========================================");
    return true;
  }
}

// Direct Resend API integration (no dependency package needed)
export class ResendEmailProvider implements IEmailProvider {
  private apiKey: string;
  private fromAddress: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.fromAddress = process.env.EMAIL_FROM || "Nexus Onboarding <onboarding@resend.dev>";
  }

  async sendEmail(params: EmailParams): Promise<boolean> {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          from: this.fromAddress,
          to: [params.to],
          subject: params.subject,
          html: params.html,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Resend API error response:", errorText);
        return false;
      }

      return true;
    } catch (error) {
      console.error("Failed to send email via Resend Provider:", error);
      return false;
    }
  }
}

// Service Layer instantiator
export function getEmailProvider(): IEmailProvider {
  if (process.env.RESEND_API_KEY) {
    return new ResendEmailProvider(process.env.RESEND_API_KEY);
  }
  return new ConsoleEmailProvider();
}

// HTML Templates & Notification Trigger Functions
export async function sendAdminNotification(user: User): Promise<boolean> {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@nexus.com";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #4f46e5; margin-bottom: 20px;">New Nexus Registration Request</h2>
      <p>A new user has registered on your private Nexus instance and is awaiting approval.</p>
      
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <tr>
          <td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f1f5f9;">Name:</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;">${user.name}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f1f5f9;">Email:</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;">${user.email}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f1f5f9;">Registered At:</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;">${user.createdAt.toLocaleString()}</td>
        </tr>
      </table>
      
      <div style="margin-top: 30px;">
        <a href="${appUrl}/admin" style="background-color: #4f46e5; color: white; padding: 10px 16px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Open Admin Dashboard</a>
      </div>
      
      <p style="color: #64748b; font-size: 12px; margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 15px;">
        This is an automated notification from your Nexus server.
      </p>
    </div>
  `;

  const provider = getEmailProvider();
  return provider.sendEmail({
    to: adminEmail,
    subject: "New Nexus Registration Request",
    html,
  });
}

export async function sendUserApprovalNotification(user: User): Promise<boolean> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #10b981; margin-bottom: 20px;">Your Nexus Account is Approved!</h2>
      <p>Hello ${user.name.split(" ")[0]},</p>
      <p>We are excited to let you know that your registration request for Nexus has been approved by the administrator.</p>
      <p>You can now log in and access your personal knowledge space.</p>
      
      <div style="margin-top: 35px; text-align: center;">
        <a href="${appUrl}/sign-in" style="background-color: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Go to Workspace</a>
      </div>
      
      <p style="color: #64748b; font-size: 12px; margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 15px;">
        Sent securely from Nexus.
      </p>
    </div>
  `;

  const provider = getEmailProvider();
  return provider.sendEmail({
    to: user.email,
    subject: "Your Nexus account has been approved.",
    html,
  });
}

export async function sendUserRejectionNotification(user: User): Promise<boolean> {
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #ef4444; margin-bottom: 20px;">Nexus Access Request Update</h2>
      <p>Hello ${user.name.split(" ")[0]},</p>
      <p>Thank you for your interest in Nexus. Your registration request was declined by the administrator.</p>
      <p>This is a private instance, and registrations are limited to trusted testers and close contacts.</p>
      
      <p style="color: #64748b; font-size: 12px; margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 15px;">
        If you believe this is a mistake, please reach out to the administrator directly.
      </p>
    </div>
  `;

  const provider = getEmailProvider();
  return provider.sendEmail({
    to: user.email,
    subject: "Your registration request has been declined.",
    html,
  });
}
