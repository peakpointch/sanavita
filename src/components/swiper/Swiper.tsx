import React, { type ReactNode } from "react";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import { Swiper as ReactSwiper } from "swiper/react";
import type { AutoplayOptions, Swiper as SwiperInstance, SwiperOptions } from "swiper/types";

import "swiper/css";
import "swiper/css/pagination";
import "./swiper.css";
import { cn } from "@/lib/utils";

import { SwiperNavigation } from "./SwiperNavigation";

export interface SwiperProps {
  children?: ReactNode;
  className?: string;
  slidesPerView?: SwiperOptions["slidesPerView"];
  breakpoints?: SwiperOptions["breakpoints"];
  loop?: boolean;
  allowTouchMove?: boolean;
  autoHeight?: boolean;
  spaceBetween?: number;
  centeredSlides?: boolean;
  followFinger?: boolean;
  autoplay?: false | Pick<AutoplayOptions, "delay">;
  navigation?: boolean;
  navigationEnabled?: boolean;
  hideNavigationIfAllSlidesFit?: boolean;
  pagination?: boolean;
  enabled?: boolean;
  initialSlide?: number;
  onBeforeInit?: (swiper: SwiperInstance) => void;
  onSwiper?: (swiper: SwiperInstance) => void;
}

function getVisibleRatio(element: HTMLElement): number {
  const rect = element.getBoundingClientRect();
  const width = Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
  const height = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
  const area = rect.width * rect.height;

  return area > 0 ? (width * height) / area : 0;
}

function useViewportAutoplay(swiper: SwiperInstance | null, enabled: boolean, threshold = 0.25) {
  React.useEffect(() => {
    if (!swiper || swiper.destroyed || !enabled || typeof IntersectionObserver === "undefined") {
      return;
    }

    const updateAutoplay = (isVisible: boolean) => {
      if (!swiper.autoplay || swiper.destroyed) return;

      if (!isVisible) {
        swiper.autoplay.pause();
        return;
      }

      if (!swiper.el.matches(":hover")) swiper.autoplay.resume();
    };

    updateAutoplay(getVisibleRatio(swiper.el) >= threshold);

    const observer = new IntersectionObserver(
      ([entry]) => updateAutoplay(entry.intersectionRatio >= threshold),
      { threshold: [0, threshold] },
    );
    observer.observe(swiper.el);

    return () => observer.disconnect();
  }, [enabled, swiper, threshold]);
}

export function Swiper({
  children,
  className,
  slidesPerView = 1,
  breakpoints,
  loop = false,
  allowTouchMove = true,
  autoHeight = false,
  spaceBetween = 0,
  centeredSlides = false,
  followFinger = true,
  autoplay = false,
  enabled = true,
  navigation = true,
  navigationEnabled = enabled,
  hideNavigationIfAllSlidesFit = false,
  pagination = false,
  initialSlide = 0,
  onBeforeInit,
  onSwiper,
}: SwiperProps) {
  const [swiper, setSwiper] = React.useState<SwiperInstance | null>(null);
  const previousSelector = '[data-swiper-navigation="previous"]';
  const nextSelector = '[data-swiper-navigation="next"]';
  const autoplayEnabled = enabled && autoplay !== false;

  useViewportAutoplay(swiper, autoplayEnabled);

  const handleSwiper = React.useCallback(
    (instance: SwiperInstance) => {
      setSwiper(instance);

      if (navigation && instance.navigation) {
        const previous = instance.el.querySelector<HTMLElement>(previousSelector);
        const next = instance.el.querySelector<HTMLElement>(nextSelector);
        const navigationParams = instance.params.navigation;

        if (previous && next && navigationParams && typeof navigationParams !== "boolean") {
          instance.params.navigation = {
            ...navigationParams,
            prevEl: previous,
            nextEl: next,
          };
          instance.navigation.init();
          instance.navigation.update();
          if (!navigationEnabled) {
            previous.setAttribute("disabled", "");
            next.setAttribute("disabled", "");
          }
        }
      }

      onSwiper?.(instance);
    },
    [navigation, navigationEnabled, nextSelector, onSwiper, previousSelector],
  );

  React.useEffect(() => {
    if (!swiper || swiper.destroyed || !swiper.navigation) return;

    if (navigation) {
      const previous = swiper.el.querySelector<HTMLElement>(previousSelector);
      const next = swiper.el.querySelector<HTMLElement>(nextSelector);
      const navigationParams = swiper.params.navigation;

      if (previous && next && navigationParams && typeof navigationParams !== "boolean") {
        swiper.navigation.destroy();
        swiper.params.navigation = {
          ...navigationParams,
          prevEl: previous,
          nextEl: next,
        };
        swiper.navigation.init();
        swiper.navigation.update();
        if (!navigationEnabled) {
          previous.setAttribute("disabled", "");
          next.setAttribute("disabled", "");
        }
      }
    } else {
      swiper.navigation.destroy();
    }
  }, [navigation, navigationEnabled, nextSelector, previousSelector, swiper]);

  return (
    <ReactSwiper
      modules={[Navigation, Pagination, Autoplay]}
      className={cn("swiper-component w-full", className)}
      slidesPerView={slidesPerView}
      breakpoints={breakpoints}
      breakpointsBase="container"
      loop={loop}
      allowTouchMove={allowTouchMove}
      autoHeight={autoHeight}
      spaceBetween={spaceBetween}
      centeredSlides={centeredSlides}
      followFinger={followFinger}
      autoplay={
        autoplayEnabled
          ? {
              delay: autoplay.delay,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }
          : false
      }
      navigation={false}
      pagination={pagination ? { clickable: true } : false}
      enabled={enabled}
      initialSlide={initialSlide}
      observer
      observeParents
      observeSlideChildren
      resizeObserver
      updateOnWindowResize
      onBeforeInit={onBeforeInit}
      onSwiper={handleSwiper}
    >
      {navigation && (
        <SwiperNavigation
          slot="container-start"
          className={cn(
            "mb-4",
            hideNavigationIfAllSlidesFit && "[&:has(.swiper-button-lock)]:hidden",
          )}
          buttonClassName={cn(hideNavigationIfAllSlidesFit && "[&.swiper-button-lock]:hidden")}
          enabled={navigationEnabled}
        />
      )}
      {children}
    </ReactSwiper>
  );
}
