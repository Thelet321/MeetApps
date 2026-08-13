import { notFound } from "next/navigation";
import { ResetPasswordForm } from "./ResetPasswordForm";

export default async function AdminResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) notFound();

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-ceramics-50 to-gel-50 px-4">
      <ResetPasswordForm token={token} />
    </div>
  );
}
