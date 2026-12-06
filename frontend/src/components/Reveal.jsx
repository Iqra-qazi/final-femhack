import { useEffect, useRef, useState } from "react";

export default function Reveal({ children, delay = 0, className = "" }) {
  const elementRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const showImmediately = () => setIsVisible(true);

    if (motionPreference.matches || !("IntersectionObserver" in window)) {
      showImmediately();
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          showImmediately();
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.15 }
    );
    const handleMotionChange = (event) => {
      if (event.matches) showImmediately();
    };

    motionPreference.addEventListener("change", handleMotionChange);
    observer.observe(element);

    return () => {
      observer.disconnect();
      motionPreference.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <div
      ref={elementRef}
      className={`translate-y-4 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:animate-none ${
        isVisible ? "animate-fade-up" : ""
      } ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}
