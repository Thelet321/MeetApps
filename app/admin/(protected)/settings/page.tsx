import { ChangePasswordForm } from "./ChangePasswordForm";

export default function AdminSettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">שינוי סיסמה</h2>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
