import { Hero } from "@/components/sections/Hero";
import { CaseStudies } from "@/components/sections/CaseStudies";
import { Explore } from "@/components/sections/Explore";
import { ClosingCta } from "@/components/sections/ClosingCta";

export default function HomePage() {
  return (
    <>
      <Hero />
      <CaseStudies />
      <Explore />
      <ClosingCta />
    </>
  );
}
