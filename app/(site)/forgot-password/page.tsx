import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";
import { PatternBackground } from "@/components/PatternBackground";

export default function ForgotPasswordPage() {
  return (
    <div className="flex flex-col items-center gap-5 py-4">
      <PatternBackground pattern="wavy" />
      <h1 className="inline-block w-fit rounded-lg bg-white/90 px-3 py-1 text-lg font-bold text-ink">שכחתי סיסמה</h1>
      <ForgotPasswordForm />
    </div>
  );
}
