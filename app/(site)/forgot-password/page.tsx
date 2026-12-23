import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";
import { isEmailDeliveryEnabled } from "@/lib/email";
import { BUSINESS } from "@/lib/legal";

export default function ForgotPasswordPage() {
  return (
    <div className="flex flex-col items-center gap-5 py-4">
      <h1 className="inline-block w-fit rounded-lg bg-white/90 px-3 py-1 text-lg font-bold text-ink">שכחתי סיסמה</h1>
      {isEmailDeliveryEnabled() ? (
        <ForgotPasswordForm />
      ) : (
        <div className="w-full rounded-2xl bg-white p-5 text-center shadow-sm">
          <p className="text-ink">
            לאיפוס סיסמה צרו קשר עם {BUSINESS.ownerName.split(" ")[0]}:{" "}
            <a href={`tel:${BUSINESS.phone}`} className="ltr-field inline-block font-semibold underline">
              {BUSINESS.phone}
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
