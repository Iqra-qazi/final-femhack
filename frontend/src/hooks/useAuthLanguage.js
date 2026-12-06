import { useEffect, useState } from "react";
import { translations } from "../lib/i18n.js";

export default function useAuthLanguage() {
  const [language, setLanguage] = useState(() =>
    document.documentElement.lang === "ur" ? "ur" : "en"
  );

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ur" ? "rtl" : "ltr";
  }, [language]);

  return {
    language,
    setLanguage,
    direction: language === "ur" ? "rtl" : "ltr",
    copy: translations[language].auth
  };
}
