import KeystaticApp from "../keystatic";
import { EditorNotConnected } from "../not-connected";

export const metadata = {
  title: "Editor",
  robots: { index: false, follow: false },
};

// The editor only works in local dev (writes to disk) or once the GitHub App
// is connected (writes commits). On a deployment without it, show how to
// connect instead of an editor that cannot save.
const ready =
  process.env.NODE_ENV === "development" ||
  Boolean(process.env.NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG);

export default function Page() {
  return ready ? <KeystaticApp /> : <EditorNotConnected />;
}
