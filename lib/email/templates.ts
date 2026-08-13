function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function signupConfirmationEmail(customerName: string): { subject: string; html: string } {
  const subject = "ההרשמה שלך אושרה - MeetApps";
  const html = `
    <div dir="rtl" style="font-family: Arial, Helvetica, sans-serif; max-width: 480px; margin: 0 auto; background: #fdeaf2; padding: 24px; border-radius: 16px;">
      <h1 style="color: #4a3b31; font-size: 20px; margin: 0 0 12px;">היי ${escapeHtml(customerName)} 👋</h1>
      <p style="color: #4a3b31; font-size: 15px; line-height: 1.7; margin: 0 0 12px;">
        ההרשמה שלך הושלמה בהצלחה! מעכשיו אפשר להתחבר עם האימייל והסיסמה שבחרת כדי להירשם לחוגים ולרכוש כרטיסיות.
      </p>
      <p style="color: #8a7a6d; font-size: 13px; margin: 20px 0 0;">אם לא נרשמת בעצמך, אפשר פשוט להתעלם מהמייל הזה.</p>
    </div>
  `;
  return { subject, html };
}

/** Sent when a customer or the admin requests a password reset. resetUrl already includes the token. */
export function passwordResetEmail(name: string, resetUrl: string): { subject: string; html: string } {
  const subject = "איפוס סיסמה - MeetApps";
  const html = `
    <div dir="rtl" style="font-family: Arial, Helvetica, sans-serif; max-width: 480px; margin: 0 auto; background: #faf6ee; padding: 24px; border-radius: 16px;">
      <h1 style="color: #4a3b31; font-size: 20px; margin: 0 0 12px;">היי ${escapeHtml(name)} 👋</h1>
      <p style="color: #4a3b31; font-size: 15px; line-height: 1.7; margin: 0 0 12px;">
        קיבלנו בקשה לאיפוס הסיסמה שלך. לחצי על הכפתור כדי לבחור סיסמה חדשה — הקישור בתוקף לשעה אחת.
      </p>
      <p style="margin: 20px 0;">
        <a href="${resetUrl}" style="display: inline-block; background: #a8402c; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 999px; font-weight: bold;">איפוס סיסמה</a>
      </p>
      <p style="color: #8a7a6d; font-size: 13px; margin: 20px 0 0;">אם לא ביקשת לאפס סיסמה, אפשר פשוט להתעלם מהמייל הזה — הסיסמה שלך לא תשתנה.</p>
    </div>
  `;
  return { subject, html };
}

/** Sent when the owner manually confirms a Bit/cash payment for a booking, punch card, or subscription. */
export function paymentConfirmedEmail(customerName: string, description: string): { subject: string; html: string } {
  const subject = "ההזמנה שלך אושרה - MeetApps";
  const html = `
    <div dir="rtl" style="font-family: Arial, Helvetica, sans-serif; max-width: 480px; margin: 0 auto; background: #fdeaf2; padding: 24px; border-radius: 16px;">
      <h1 style="color: #4a3b31; font-size: 20px; margin: 0 0 12px;">היי ${escapeHtml(customerName)} 👋</h1>
      <p style="color: #4a3b31; font-size: 15px; line-height: 1.7; margin: 0 0 12px;">
        התשלום עבור <strong>${escapeHtml(description)}</strong> התקבל וההזמנה שלך אושרה סופית!
      </p>
      <p style="color: #8a7a6d; font-size: 13px; margin: 20px 0 0;">אפשר לראות את כל ההרשמות שלך בעמוד &quot;ההרשמות שלי&quot; באתר.</p>
    </div>
  `;
  return { subject, html };
}
