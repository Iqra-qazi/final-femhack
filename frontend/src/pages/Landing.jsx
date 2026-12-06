import { useEffect, useState } from "react";
import FAQ from "../components/FAQ.jsx";
import Footer from "../components/Footer.jsx";
import Hero from "../components/Hero.jsx";
import HowItWorks from "../components/HowItWorks.jsx";
import Navbar from "../components/Navbar.jsx";
import ProviderCTA from "../components/ProviderCTA.jsx";
import Services from "../components/Services.jsx";
import ServicesMarquee from "../components/ServicesMarquee.jsx";
import Stats from "../components/Stats.jsx";
import Trust from "../components/Trust.jsx";
import { translations } from "../lib/i18n.js";

export default function Landing() {
  const [language, setLanguage] = useState("en");
  const copy = translations[language];
  const direction = language === "ur" ? "rtl" : "ltr";

  useEffect(() => {
    const root = document.documentElement;
    const previousLanguage = root.lang;
    const previousDirection = root.dir;

    root.lang = language;
    root.dir = direction;

    return () => {
      root.lang = previousLanguage;
      root.dir = previousDirection;
    };
  }, [direction, language]);

  return (
    <main id="top" lang={language} dir={direction} className="min-h-screen bg-ink">
      <Navbar language={language} onLanguageChange={setLanguage} copy={copy} />
      <Hero copy={copy.hero} />
      <ServicesMarquee copy={copy.marquee} />
      <Services copy={copy.services} />
      <HowItWorks copy={copy.howItWorks} />
      <Trust copy={copy.trust} />
      <Stats copy={copy.stats} language={language} />
      <ProviderCTA copy={copy.providerCTA} />
      <FAQ copy={copy.faq} />
      <Footer language={language} onLanguageChange={setLanguage} copy={copy} />
    </main>
  );
}
