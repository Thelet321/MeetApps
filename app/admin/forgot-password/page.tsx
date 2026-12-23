import { isEmailDeliveryEnabled } from "@/lib/email";
import { AdminForgotPasswordForm } from "./AdminForgotPasswordForm";

export default function AdminForgotPasswordPage() {
  if (isEmailDeliveryEnabled()) return <AdminForgotPasswordForm />;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-ceramics-50 to-gel-50 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-sm">
        <h1 className="mb-2 text-lg font-bold text-ink">שכחתי סיסמה</h1>
        <p className="text-ink">איפוס סיסמה אוטומטי אינו זמין כרגע. לאיפוס סיסמת הניהול יש לפנות למפתח/ת האתר.</p>
      </div>
    </div>
  );
}
