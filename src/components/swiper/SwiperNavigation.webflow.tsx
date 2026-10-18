import { props } from "@webflow/data-types";
import { declareComponent } from "@webflow/react";
import React from "react";

import "@/styles/components/globals.css";

import { SwiperNavigation } from "./SwiperNavigation";
import { connectSwiperNavigation } from "./swiper-registry";

interface WebflowSwiperNavigationProps {
  visibility: boolean;
  swiperId?: string;
}

function WebflowSwiperNavigation({ visibility, swiperId = "" }: WebflowSwiperNavigationProps) {
  const connect = React.useCallback(
    (previous: HTMLButtonElement, next: HTMLButtonElement) =>
      connectSwiperNavigation(swiperId, previous, next),
    [swiperId],
  );

  if (!visibility) return null;

  return <SwiperNavigation className="wf" onButtonsReady={connect} swiperId={swiperId} />;
}

export default declareComponent(WebflowSwiperNavigation, {
  name: "Swiper Navigation",
  props: {
    visibility: props.Visibility({
      group: "Visibility",
      name: "Visibility",
      defaultValue: true,
    }),
    swiperId: props.Text({
      group: "Settings",
      name: "Swiper ID",
      defaultValue: "swiper-1",
      tooltip: "Must match the ID on the Swiper component you want to control.",
    }),
  },
});
