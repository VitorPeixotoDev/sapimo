import { LandingFooter } from "@/components/landing/footer";
import { LandingHeader } from "@/components/landing/header";
import { LandingLoginProvider } from "@/components/landing/login-provider";
import {
  ClosingSection,
  CommunitySection,
  EcosystemSection,
  HeroSection,
  PresenceSection,
  StudioSection,
  VoicesSection,
} from "@/components/landing/sections";

export function LandingPage({
  loginOpen = false,
  callbackUrl = "/",
}: {
  loginOpen?: boolean;
  callbackUrl?: string;
}) {
  return (
    <LandingLoginProvider defaultOpen={loginOpen} callbackUrl={callbackUrl}>
      <div className="landing flex min-h-screen flex-1 flex-col bg-landing-surface font-landing-display text-landing-ink antialiased selection:bg-landing-secondary-container">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-landing-primary focus:px-4 focus:py-2 focus:text-landing-on-primary"
        >
          Ir para o conteúdo
        </a>
        <LandingHeader />
        <main id="conteudo" className="w-full bg-landing-surface pt-20">
          <HeroSection />
          <EcosystemSection />
          <StudioSection />
          <PresenceSection />
          <CommunitySection />
          <VoicesSection />
          <ClosingSection />
        </main>
        <LandingFooter />
      </div>
    </LandingLoginProvider>
  );
}
