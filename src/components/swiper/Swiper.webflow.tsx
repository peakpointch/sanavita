import { props } from "@webflow/data-types";
import { declareComponent, useWebflowContext } from "@webflow/react";
import React, { type ReactElement, type ReactNode } from "react";
import type { Swiper as SwiperInstance, SwiperOptions } from "swiper/types";

import "@/styles/components/globals.css";

import { Swiper } from "./Swiper";
import { registerSwiper } from "./swiper-registry";

interface WebflowSwiperProps {
  visibility: boolean;
  swiperId?: string;
  slides?: ReactNode;
  slidesPerViewDesktop?: number;
  slidesPerViewTablet?: number;
  slidesPerViewMobileLandscape?: number;
  slidesPerViewMobilePortrait?: number;
  automaticSlideWidth: boolean;
  loop: boolean;
  allowTouchMove: boolean;
  autoHeight: boolean;
  spaceBetween?: number;
  centeredSlides: boolean;
  autoplay: boolean;
  autoplayDelay?: number;
  followFinger: boolean;
  navigation: boolean;
  hideNavigationIfAllSlidesFit: boolean;
  pagination: boolean;
  designerPreviewSlide?: number;
}

type SlotElementProps = {
  slot?: string;
};

type ElementAwareSwiper = SwiperInstance & {
  hostEl: HTMLElement;
  slidesEl: HTMLElement;
  wrapperEl: HTMLElement;
};

const TRACK_CLASS_NAME = "swiper-component__track";
const AUTO_HEIGHT_TRACK_CLASS_NAME = "swiper-component__track--auto-height";

function getHostElement(element: HTMLElement | null): HTMLElement | undefined {
  const root = element?.getRootNode();

  return root instanceof ShadowRoot ? (root.host as HTMLElement) : undefined;
}

function getSlidesTrack(
  instance: SwiperInstance,
  hostElement: HTMLElement,
): HTMLElement | undefined {
  const slot = instance.el.querySelector<HTMLSlotElement>('slot[name="slides"]');
  const assignedElement = slot
    ?.assignedElements({ flatten: true })
    .find((element): element is HTMLElement => element instanceof HTMLElement);
  const fallbackElement = hostElement.querySelector<HTMLElement>(':scope > [slot="slides"]');
  const root = assignedElement ?? fallbackElement;

  if (!root) return undefined;

  return root.matches(`[data-swiper-element="wrapper"]`)
    ? root
    : (root.querySelector<HTMLElement>(`[data-swiper-element="wrapper"]`) ?? root);
}

function WebflowSwiper({
  visibility = true,
  swiperId = "swiper-1",
  slides,
  slidesPerViewDesktop = 1,
  slidesPerViewTablet = 1,
  slidesPerViewMobileLandscape = 1,
  slidesPerViewMobilePortrait = 1,
  automaticSlideWidth = false,
  loop = false,
  allowTouchMove = true,
  autoHeight = false,
  spaceBetween = 0,
  centeredSlides = false,
  autoplay = false,
  autoplayDelay = 5,
  followFinger = true,
  navigation = true,
  hideNavigationIfAllSlidesFit = false,
  pagination = false,
  designerPreviewSlide = 1,
}: WebflowSwiperProps) {
  const { interactive } = useWebflowContext();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const connectedTrackRef = React.useRef<HTMLElement | null>(null);
  const [hostElement, setHostElement] = React.useState<HTMLElement>();
  const [swiper, setSwiper] = React.useState<SwiperInstance | null>(null);

  React.useLayoutEffect(() => {
    setHostElement(getHostElement(rootRef.current));
  }, []);

  const connectSlides = React.useCallback(
    (instance: SwiperInstance): HTMLElement | undefined => {
      if (!hostElement) return undefined;

      const slidesTrack = getSlidesTrack(instance, hostElement);
      if (!slidesTrack) return undefined;

      const elementSwiper = instance as ElementAwareSwiper;
      if (connectedTrackRef.current && connectedTrackRef.current !== slidesTrack) {
        connectedTrackRef.current.classList.remove(
          TRACK_CLASS_NAME,
          AUTO_HEIGHT_TRACK_CLASS_NAME,
        );
      }
      slidesTrack.classList.add(TRACK_CLASS_NAME);
      slidesTrack.classList.toggle(AUTO_HEIGHT_TRACK_CLASS_NAME, instance.params.autoHeight);
      elementSwiper.hostEl = hostElement;
      elementSwiper.wrapperEl = slidesTrack;
      elementSwiper.slidesEl = slidesTrack;
      connectedTrackRef.current = slidesTrack;
      return slidesTrack;
    },
    [hostElement],
  );

  React.useEffect(() => {
    if (!swiper || swiper.destroyed) return;

    const slot = swiper.el.querySelector<HTMLSlotElement>('slot[name="slides"]');
    if (!slot) return;

    if (typeof MutationObserver === "undefined") return;

    let frame = 0;
    let observedTrack: HTMLElement | null = null;
    let updating = false;
    const trackObserver = new MutationObserver(() => {
      if (!updating) updateSlides();
    });

    const observeTrack = (track: HTMLElement) => {
      if (observedTrack === track) return;

      trackObserver.disconnect();
      trackObserver.observe(track, { childList: true });
      observedTrack = track;
    };

    const updateSlides = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        if (swiper.destroyed) return;

        const track = connectSlides(swiper);
        if (!track) return;

        trackObserver.disconnect();
        observedTrack = track;
        if (track.children.length === 0) {
          observeTrack(track);
          return;
        }
        updating = true;
        swiper.update();
        updating = false;
        observeTrack(track);
      });
    };

    const initialTrack = connectSlides(swiper);
    if (initialTrack) observeTrack(initialTrack);

    slot.addEventListener("slotchange", updateSlides);

    return () => {
      window.cancelAnimationFrame(frame);
      slot.removeEventListener("slotchange", updateSlides);
      trackObserver.disconnect();
    };
  }, [connectSlides, swiper]);

  React.useEffect(() => {
    if (!swiper || swiper.destroyed) return;

    const frame = window.requestAnimationFrame(() => {
      const slidesTrack = (swiper as ElementAwareSwiper).slidesEl;
      if (!slidesTrack || slidesTrack.children.length === 0) return;

      swiper.update();

      if (interactive) {
        if (swiper.params.loop) swiper.slideToLoop(0, 0, false);
        else swiper.slideTo(0, 0, false);
        return;
      }

      const lastSlideIndex = Math.max(0, swiper.slides.length - 1);
      const previewIndex = Math.min(Math.max(0, designerPreviewSlide - 1), lastSlideIndex);
      swiper.slideTo(previewIndex, swiper.params.speed, false);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [designerPreviewSlide, interactive, swiper]);

  React.useEffect(() => {
    if (!swiper || swiper.destroyed || !swiperId.trim()) return;

    return registerSwiper(swiperId, swiper, {
      hideNavigationIfAllSlidesFit,
      // External navigation is independent from the optional built-in toolbar.
      // `navigation` only controls whether the toolbar is rendered inside this
      // component; linked navigation components should remain usable when it is
      // hidden.
      navigationEnabled: interactive,
    });
  }, [hideNavigationIfAllSlidesFit, interactive, swiper, swiperId]);

  const slottedSlides = React.isValidElement(slides)
    ? React.cloneElement(slides as ReactElement<SlotElementProps>, {
        slot: "wrapper-start",
      })
    : slides;

  const slidesPerView: SwiperOptions["slidesPerView"] = automaticSlideWidth
    ? "auto"
    : slidesPerViewMobilePortrait;
  const breakpoints: SwiperOptions["breakpoints"] | undefined = automaticSlideWidth
    ? undefined
    : {
        480: { slidesPerView: slidesPerViewMobileLandscape },
        768: { slidesPerView: slidesPerViewTablet },
        992: { slidesPerView: slidesPerViewDesktop },
      };
  const layoutKey = [
    automaticSlideWidth,
    slidesPerViewDesktop,
    slidesPerViewTablet,
    slidesPerViewMobileLandscape,
    slidesPerViewMobilePortrait,
    spaceBetween,
    autoHeight,
    centeredSlides,
  ].join(":");

  if (!visibility) return null;

  return (
    <div ref={rootRef} className="w-full min-w-0" data-swiper-id={swiperId}>
      {hostElement ? (
        <Swiper
          key={layoutKey}
          className="wf"
          slidesPerView={slidesPerView}
          breakpoints={breakpoints}
          loop={interactive && loop}
          allowTouchMove={interactive && allowTouchMove}
          autoHeight={autoHeight}
          spaceBetween={spaceBetween}
          centeredSlides={centeredSlides}
          autoplay={interactive && autoplay ? { delay: autoplayDelay * 1000 } : false}
          followFinger={followFinger}
          navigation={navigation}
          navigationEnabled={interactive && navigation}
          hideNavigationIfAllSlidesFit={hideNavigationIfAllSlidesFit}
          pagination={pagination}
          enabled
          initialSlide={0}
          onBeforeInit={connectSlides}
          onSwiper={setSwiper}
        >
          {slottedSlides}
        </Swiper>
      ) : (
        slides
      )}
    </div>
  );
}

export default declareComponent(WebflowSwiper, {
  name: "Swiper",
  props: {
    visibility: props.Visibility({
      group: "Visibility",
      name: "Visibility",
      defaultValue: true,
    }),
    navigation: props.Visibility({
      group: "Visibility",
      name: "Navigation",
      defaultValue: true,
    }),
    hideNavigationIfAllSlidesFit: props.Boolean({
      group: "Visibility",
      name: "Hide navigation if slides fit",
      tooltip: "Hide built-in and linked navigation when all slides fit in the viewport.",
      defaultValue: false,
    }),
    pagination: props.Visibility({
      group: "Visibility",
      name: "Pagination",
      defaultValue: false,
    }),

    swiperId: props.Text({
      group: "Settings",
      name: "Swiper ID",
      defaultValue: "swiper-1",
      tooltip: "Use a unique ID to connect external Swiper Navigation components.",
    }),
    loop: props.Boolean({
      group: "Settings",
      name: "Loop",
      defaultValue: false,
    }),
    allowTouchMove: props.Boolean({
      group: "Settings",
      name: "Touch move",
      defaultValue: false,
    }),
    autoHeight: props.Boolean({
      group: "Settings",
      name: "Auto height",
      defaultValue: false,
    }),
    spaceBetween: props.Number({
      group: "Settings",
      name: "Space between",
      tooltip: "Gap between slides in pixels.",
      defaultValue: 0,
      min: 0,
      decimals: 0,
    }),
    centeredSlides: props.Boolean({
      group: "Settings",
      name: "Centered slides",
      defaultValue: false,
    }),
    followFinger: props.Boolean({
      group: "Settings",
      name: "Follow finger",
      defaultValue: true,
    }),
    autoplay: props.Boolean({
      group: "Settings",
      name: "Autoplay",
      defaultValue: false,
    }),
    autoplayDelay: props.Number({
      group: "Settings",
      name: "Autoplay delay",
      tooltip: "Delay between slides in seconds.",
      defaultValue: 5,
      min: 0,
      decimals: 2,
    }),

    automaticSlideWidth: props.Boolean({
      group: "Slides per view",
      name: "Automatic slide width",
      tooltip: "Use each .swiper-slide element's Webflow width and ignore the responsive counts.",
      defaultValue: false,
    }),
    slidesPerViewDesktop: props.Number({
      group: "Slides per view",
      name: "Desktop",
      defaultValue: 1,
      min: 1,
      decimals: 0,
    }),
    slidesPerViewTablet: props.Number({
      group: "Slides per view",
      name: "Tablet",
      defaultValue: 1,
      min: 1,
      decimals: 0,
    }),
    slidesPerViewMobileLandscape: props.Number({
      group: "Slides per view",
      name: "Mobile landscape",
      defaultValue: 1,
      min: 1,
      decimals: 0,
    }),
    slidesPerViewMobilePortrait: props.Number({
      group: "Slides per view",
      name: "Mobile portrait",
      defaultValue: 1,
      min: 1,
      decimals: 0,
    }),

    designerPreviewSlide: props.Number({
      group: "Preview",
      name: "Preview slide",
      tooltip: "One-based slide number shown on the non-interactive Designer canvas.",
      defaultValue: 1,
      min: 1,
      decimals: 0,
    }),
    slides: props.Slot({
      group: "Slides",
      name: "Slides",
      tooltip:
        "Add direct child elements and give each one the class .swiper-slide. For CMS slides, add data-swiper-element=wrapper to the collection list wrapper.",
    }),
  },
});
