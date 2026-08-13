import { notFound } from "next/navigation";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import { PatternBackground } from "@/components/PatternBackground";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) notFound();

  return (
    <div className="flex flex-col items-center gap-5 py-4">
      <PatternBackground pattern="wavy" />
      <h1 className="inline-block w-fit rounded-lg bg-white/90 px-3 py-1 text-lg font-bold text-ink">
        בחירת סיסמה חדשה
      </h1>
      <ResetPasswordForm token={token} />
    </div>
  );
}
