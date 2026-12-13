// The editor covers the whole viewport so the public nav, footer and chat
// widget (z-index 9000) from the root layout stay out of the way. <main> normally sets
// z-index (a stacking context that would trap this overlay), so it is reset
// here, on editor routes only.
export default function KeystaticLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{`#main{z-index:auto}`}</style>
      <div className="fixed inset-0 z-[9100] overflow-auto bg-white text-black">{children}</div>
    </>
  );
}
