import { PageShell } from "@/components/layout/PageHeader";
import { ContactForm } from "@/components/sections/Contact";

export const metadata = {
  title: "Get in touch",
  description: "Contact Mihai Ferencz about cloud, platform or infrastructure roles and projects.",
};

export default function ContactPage() {
  return (
    <PageShell
      title="Get in touch"
      intro="Hiring for a cloud, platform or infrastructure role, or need a hand with an estate? Send a note and I will reply by email."
    >
      <ContactForm />
    </PageShell>
  );
}
