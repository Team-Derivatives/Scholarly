"use client";

import { MotionConfig } from "motion/react";
import { AiEngineSection } from "./AiEngineSection";
import { CertificateVerificationSection } from "./CertificateVerificationSection";
import { CoreModulesSection } from "./CoreModulesSection";
import { FaqSection } from "./FaqSection";
import { FeaturedCoursesSection } from "./FeaturedCoursesSection";
import { HeroSection } from "./HeroSection";
import { MetricsLedgerSection } from "./MetricsLedgerSection";
import { NewsletterCtaSection } from "./NewsletterCtaSection";
import { PricingSection } from "./PricingSection";
import { RoleWorkflowSection } from "./RoleWorkflowSection";
import { TestimonialsSection } from "./TestimonialsSection";

export function LandingPageContent() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex flex-col">
        <HeroSection />
        <MetricsLedgerSection />
        <CoreModulesSection />
        <AiEngineSection />
        <FeaturedCoursesSection />
        <RoleWorkflowSection />
        <CertificateVerificationSection />
        <PricingSection />
        <TestimonialsSection />
        <FaqSection />
        <NewsletterCtaSection />
      </div>
    </MotionConfig>
  );
}
