import { FeatureGrid, LandingHero, SupportNotice } from "@/features/landing";

export default function PublicHomePage() {
  return (
    <main className="flex-1">
      <LandingHero />
      <SupportNotice />
      <FeatureGrid />
    </main>
  );
}
