import { useEffect } from 'react';
import { Hero } from '../components/hero';
import { Cta, Faq, Features, HowItWorks, Industries, Logos, Pricing, Testimonials } from '../components/sections';

export default function LandingPage() {
  useEffect(() => {
    document.title = 'Slotra — Appointment booking & scheduling';
  }, []);
  return (
    <>
      <Hero />
      <Logos />
      <Features />
      <HowItWorks />
      <Industries />
      <Pricing />
      <Testimonials />
      <Faq />
      <Cta />
    </>
  );
}
