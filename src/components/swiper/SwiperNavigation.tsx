import React from "react";
import { cn } from "@/lib/utils";

import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons/index";

const navigationButtonClassName =
  "group flex size-10 cursor-pointer appearance-none items-center justify-center rounded-full border border-beige-200 bg-brand-50 p-0 text-neutral-800 transition-[background-color,border-color,color,opacity] duration-200 ease-in-out hover:border-brand-400 hover:text-brand-400 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-default disabled:hover:border-beige-200 disabled:hover:bg-brand-50 disabled:hover:text-neutral-800";

export interface SwiperNavigationProps {
  onButtonsReady?: (previous: HTMLButtonElement, next: HTMLButtonElement) => void | (() => void);
  enabled?: boolean;
  slot?: string;
  swiperId?: string;
  className?: string;
  buttonClassName?: string;
  previousClassName?: string;
  nextClassName?: string;
}

export function SwiperNavigation({
  onButtonsReady,
  enabled = true,
  slot,
  swiperId,
  className,
  buttonClassName,
  previousClassName,
  nextClassName,
}: SwiperNavigationProps) {
  const previousRef = React.useRef<HTMLButtonElement>(null);
  const nextRef = React.useRef<HTMLButtonElement>(null);

  React.useLayoutEffect(() => {
    if (!onButtonsReady || !previousRef.current || !nextRef.current) return;

    return onButtonsReady(previousRef.current, nextRef.current);
  }, [onButtonsReady]);

  return (
    <div
      slot={slot}
      className={cn("flex items-center justify-end gap-4 p-0", className)}
      data-swiper-id={swiperId || undefined}
    >
      <button
        ref={previousRef}
        type="button"
        className={cn(navigationButtonClassName, buttonClassName, previousClassName)}
        data-swiper-navigation="previous"
        aria-label="Previous slide"
        disabled={!enabled}
      >
        <ArrowLeftIcon />
      </button>
      <button
        ref={nextRef}
        type="button"
        className={cn(navigationButtonClassName, buttonClassName, nextClassName)}
        data-swiper-navigation="next"
        aria-label="Next slide"
        disabled={!enabled}
      >
        <ArrowRightIcon />
      </button>
    </div>
  );
}
