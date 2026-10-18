import type { Swiper as SwiperInstance } from "swiper/types";

type NavigationElements = {
  previous: HTMLButtonElement;
  next: HTMLButtonElement;
};

type NavigationState = {
  basePrevious: HTMLElement[];
  baseNext: HTMLElement[];
  external: Set<NavigationElements>;
  hideNavigationIfAllSlidesFit: boolean;
  navigationEnabled: boolean;
};

type RegisterSwiperOptions = {
  hideNavigationIfAllSlidesFit?: boolean;
  navigationEnabled?: boolean;
};

type SwiperListener = (swiper: SwiperInstance | null) => void;

type SwiperRegistry = {
  instances: Map<string, SwiperInstance>;
  listeners: Map<string, Set<SwiperListener>>;
  navigation: Map<SwiperInstance, NavigationState>;
};

const REGISTRY_KEY = "__sanavitaSwiperRegistry";

function getRegistry(): SwiperRegistry | undefined {
  if (typeof window === "undefined") return undefined;

  const windowWithRegistry = window as Window & {
    [REGISTRY_KEY]?: SwiperRegistry;
  };

  if (!windowWithRegistry[REGISTRY_KEY]) {
    windowWithRegistry[REGISTRY_KEY] = {
      instances: new Map(),
      listeners: new Map(),
      navigation: new Map(),
    };
  }

  return windowWithRegistry[REGISTRY_KEY];
}

function toElements(value: unknown): HTMLElement[] {
  const values = Array.isArray(value) ? value : [value];

  return values.filter((element): element is HTMLElement => element instanceof HTMLElement);
}

function uniqueElements(elements: HTMLElement[]): HTMLElement[] {
  return [...new Set(elements)];
}

function asNavigationTarget(elements: HTMLElement[]): HTMLElement | HTMLElement[] | null {
  if (elements.length === 0) return null;
  return elements.length === 1 ? elements[0] : elements;
}

function syncExternalNavigationVisibility(instance: SwiperInstance, state: NavigationState): void {
  state.external.forEach(({ previous }) => {
    previous.parentElement?.toggleAttribute(
      "data-swiper-navigation-locked",
      state.hideNavigationIfAllSlidesFit && instance.isLocked,
    );
  });
}

function syncExternalNavigationControls(state: NavigationState): void {
  if (state.navigationEnabled) return;

  state.external.forEach(({ previous, next }) => {
    previous.disabled = true;
    next.disabled = true;
  });
}

function refreshNavigation(instance: SwiperInstance, state: NavigationState): void {
  if (instance.destroyed || !instance.navigation) return;

  const previous = uniqueElements([
    ...state.basePrevious,
    ...[...state.external].map((elements) => elements.previous),
  ]);
  const next = uniqueElements([
    ...state.baseNext,
    ...[...state.external].map((elements) => elements.next),
  ]);
  const navigationParams = instance.params.navigation;

  if (!navigationParams || typeof navigationParams === "boolean") {
    syncExternalNavigationControls(state);
    return;
  }

  instance.navigation.destroy();
  instance.params.navigation = {
    ...navigationParams,
    prevEl: asNavigationTarget(previous),
    nextEl: asNavigationTarget(next),
  } as typeof navigationParams;
  instance.navigation.init();
  instance.navigation.update();

  syncExternalNavigationControls(state);
  syncExternalNavigationVisibility(instance, state);
}

function notifyListeners(id: string, instance: SwiperInstance | null): void {
  const listeners = getRegistry()?.listeners.get(id);
  listeners?.forEach((listener) => listener(instance));
}

export function registerSwiper(
  id: string,
  instance: SwiperInstance,
  options: RegisterSwiperOptions = {},
): () => void {
  const key = id.trim();
  const registry = getRegistry();

  if (!registry || !key) return () => undefined;

  const existing = registry.instances.get(key);
  if (existing && existing !== instance) registry.navigation.delete(existing);

  registry.instances.set(key, instance);
  const state: NavigationState = {
    basePrevious: toElements(instance.navigation?.prevEl),
    baseNext: toElements(instance.navigation?.nextEl),
    external: new Set(),
    hideNavigationIfAllSlidesFit: options.hideNavigationIfAllSlidesFit ?? true,
    navigationEnabled: options.navigationEnabled ?? true,
  };
  registry.navigation.set(instance, state);
  const updateVisibility = () => {
    const currentState = registry.navigation.get(instance);
    if (currentState) syncExternalNavigationVisibility(instance, currentState);
  };
  instance.on("lock", updateVisibility);
  instance.on("unlock", updateVisibility);
  notifyListeners(key, instance);

  return () => {
    if (registry.instances.get(key) !== instance) return;

    instance.off("lock", updateVisibility);
    instance.off("unlock", updateVisibility);
    registry.instances.delete(key);
    registry.navigation.delete(instance);
    notifyListeners(key, null);
  };
}

export function subscribeToSwiper(id: string, listener: SwiperListener): () => void {
  const key = id.trim();
  const registry = getRegistry();

  if (!registry || !key) return () => undefined;

  const listeners = registry.listeners.get(key) ?? new Set<SwiperListener>();
  listeners.add(listener);
  registry.listeners.set(key, listeners);

  const current = registry.instances.get(key);
  if (current) listener(current);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) registry.listeners.delete(key);
  };
}

export function connectSwiperNavigation(
  id: string,
  previous: HTMLButtonElement,
  next: HTMLButtonElement,
): () => void {
  const registry = getRegistry();
  if (!registry || !id.trim()) return () => undefined;

  const controls: NavigationElements = { previous, next };
  let connectedSwiper: SwiperInstance | null = null;

  const connect = (instance: SwiperInstance | null) => {
    if (connectedSwiper) {
      const state = registry.navigation.get(connectedSwiper);
      state?.external.delete(controls);
      if (state) refreshNavigation(connectedSwiper, state);
    }

    connectedSwiper = instance;

    if (connectedSwiper) {
      const state = registry.navigation.get(connectedSwiper);
      if (state) {
        state.external.add(controls);
        refreshNavigation(connectedSwiper, state);
      }
    }
  };

  const unsubscribe = subscribeToSwiper(id, connect);

  return () => {
    unsubscribe();
    connect(null);
  };
}
