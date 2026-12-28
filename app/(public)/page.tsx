import { FeatureGrid, LandingHero, SupportNotice } from "@/features/landing";

export default function PublicHomePage() {
  return (
    <main data-landing className="flex-1">
      <LandingHero />
      <SupportNotice />
      <FeatureGrid />
    </main>
  );
}
