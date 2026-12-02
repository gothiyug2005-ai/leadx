import { Hero } from "@/components/marketing/hero";
import {
  FinalCta,
  Footer,
  HowItWorks,
  TrustSection,
  UseCases,
} from "@/components/marketing/sections";

export default function LandingPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero />
      <HowItWorks />
      <UseCases />
      <TrustSection />
      <FinalCta />
      <Footer />
    </main>
  );
}
