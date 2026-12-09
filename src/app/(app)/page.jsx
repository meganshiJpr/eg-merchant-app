"use client";

import { useState, useEffect } from "react";
import { ServiceGrid } from "@/features/home/ServiceGrid";
import { useDashboard } from "@/features/dashboard/hooks/useDashboard";
import { BottomBannerSheet } from "@/features/home/components/BottomBannerSheet";
import { KycStepBanner } from "@/features/dashboard/components/KycStepBanner";

export default function HomePage() {
  const { data: dashboardData, isLoading } = useDashboard();

  const [slides, setSlides] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    if (Array.isArray(dashboardData?.slides)) {
      setSlides(dashboardData.slides);
      setCurrentSlide(0);
    } else {
      setSlides([]);
      setCurrentSlide(0);
    }
  }, [dashboardData]);

  useEffect(() => {
    if (slides.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 2000);

    return () => clearInterval(interval);
  }, [slides.length]);

  const handleSlideClick = (slide) => {
    if (!slide?.web_url) return;

    if (slide.in_app === "1" || slide.in_app === true) {
      window.location.href = slide.web_url;
    } else {
      window.open(slide.web_url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4">
      {isLoading ? (
        <div className="flex h-[140px] items-center justify-center rounded-2xl bg-border">
          <span className="text-sm text-text-2">
            Loading banners...
          </span>
        </div>
      ) : slides.length > 0 ? (
        <div className="relative w-full overflow-hidden rounded-2xl">
          <div
            className="flex w-full transition-transform duration-500 ease-in-out"
            style={{
              transform: `translateX(-${currentSlide * 100}%)`,
            }}
          >
            {slides.map((slide, index) => (
              <div
                key={`${slide.slide}-${index}`}
                className="w-full min-w-full flex-shrink-0"
              >
                <button
                  type="button"
                  onClick={() => handleSlideClick(slide)}
                  className="block w-full cursor-pointer"
                  aria-label={`Open banner ${index + 1}`}
                >
                  <img
                    src={
                      dashboardData?.slide_path
                        ? `${dashboardData.slide_path.replace(/\/$/, "")}/${String(slide.slide || "").replace(/^\//, "")}`
                        : ""
                    }
                    alt={`Banner ${index + 1}`}
                    className="block h-[140px] w-full object-cover sm:h-[240px] lg:h-[240px]"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src =
                        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 140'%3E%3Crect fill='%23f0f0f0' width='400' height='140'/%3E%3C/svg%3E";
                    }}
                  />
                </button>
              </div>
            ))}
          </div>


            {/* naviagtiondots */}
          {slides.length > 1 && (
            <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
              {slides.map((slide, index) => (
                <button
                  key={`${slide.slide}-${index}`}
                  type="button"
                  onClick={() => setCurrentSlide(index)}
                  aria-label={`Go to banner ${index + 1}`}
                  aria-current={currentSlide === index ? "true" : undefined}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    currentSlide === index
                      ? "w-5 bg-white"
                      : "w-2 bg-white/60"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      ) : null}

      <KycStepBanner />
      
      <ServiceGrid />
      <BottomBannerSheet />
    </div>
  );
}