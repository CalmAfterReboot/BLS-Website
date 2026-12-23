import { NotSignedInError } from "@/lib/vip/content/store";
import { signOutAction } from "./actions";

export function StoreError({ error }: { error: unknown }) {
  const expired = error instanceof NotSignedInError;
  return (
    <div className="max-w-xl rounded-lg border border-status-warning/40 bg-status-warning/5 p-6">
      <h2 className="text-xl font-medium text-text">{expired ? "Sign in again" : "Couldn't reach your notes"}</h2>
      <p className="mt-2 text-text-dim">
        {expired
          ? "Your GitHub sign-in has expired (it lasts 8 hours)."
          : "GitHub didn't answer. Check that the GitHub App is still installed on the content repo, then reload."}
      </p>
      {expired && (
        <form action={signOutAction} className="mt-4">
          <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-base hover:bg-accent-strong">Sign in again</button>
        </form>
      )}
    </div>
  );
}
