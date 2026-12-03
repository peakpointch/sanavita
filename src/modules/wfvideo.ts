import { Attribute, Attributes, Dataset, mergeOptions, Selector } from "peakflow";

type PlayerElement = "component" | "video" | "controls" | "play-button" | "mute-button";

type PlayerState = "muted" | "unmuted" | "playing" | "paused";

interface PlayerAttributes extends Attributes<string, string> {
  id: Attribute<"data-player-id", string>;
  element: Attribute<"data-player-element", PlayerElement>;
  buttonState: Attribute<"data-player-button-state", PlayerState>;
  autoplay: Attribute<"data-player-autoplay", boolean>;
  playsInline: Attribute<"data-player-plays-inline", boolean>;
  muted: Attribute<"data-player-muted", boolean>;
  loop: Attribute<"data-player-loop", boolean>;
}

const playerDataset = Dataset.define<PlayerAttributes>({
  id: "data-player-id",
  element: "data-player-element",
  buttonState: "data-player-button-state",
  autoplay: "data-player-autoplay",
  playsInline: "data-player-plays-inline",
  muted: "data-player-muted",
  loop: "data-player-loop",
});

interface PlayerSettings {
  id: string;
  autoplay: boolean;
  loop: boolean;
  muted: boolean;
  playsInline: boolean;
}

export class Player {
  static defaultSettings: PlayerSettings = {
    id: null,
    autoplay: true,
    loop: true,
    muted: true,
    playsInline: false,
  };

  static readonly attr = playerDataset.attr;

  public id: string;
  public component: HTMLElement;
  public video: HTMLVideoElement;
  public controls: HTMLElement;
  public settings: PlayerSettings;

  // Play button
  public playButton: HTMLElement;
  public pauseState: HTMLElement;
  public playState: HTMLElement;

  // Mute button
  public muteButton: HTMLElement;
  public muteState: HTMLElement;
  public unmuteState: HTMLElement;

  public constructor(component: HTMLElement, settings?: Partial<PlayerSettings>) {
    this.component = component;
    this.video = this.select<HTMLVideoElement>("video");

    if (!this.component || !this.video) {
      throw new Error(
        "Failed to initialize player due to missing elements. Check your attribute tagging",
      );
    }

    this.controls = this.select<HTMLElement>("controls", true);
    this.playButton = this.select("play-button", true);
    this.muteButton = this.select("mute-button", true);

    this.settings = mergeOptions(
      Player.defaultSettings,
      playerDataset.parse(this.component),
      settings,
    );

    this.id = this.settings.id;

    // Set video properties based on attributes
    this.video.autoplay = false;
    this.video.removeAttribute("autoplay");
    this.video.loop = this.settings.loop;
    this.video.muted = this.settings.muted; // Initialize mute state based on data attribute
    this.video.playsInline = this.settings.playsInline;

    if (this.settings.autoplay) {
      this.video.play(); // Only autoplay if the attribute is true
    }

    const stateSelector = Selector.attr<PlayerState>(Player.attr.buttonState);

    if (this.playButton) {
      this.pauseState = this.playButton.querySelector(stateSelector("playing"));
      this.playState = this.playButton.querySelector(stateSelector("paused"));
    }

    if (this.muteButton) {
      this.muteState = this.muteButton.querySelector(stateSelector("unmuted"));
      this.unmuteState = this.muteButton.querySelector(stateSelector("muted"));
    }

    this.initEventListeners();
  }

  public static initAll(doc: Document | Element = document) {
    const components = doc.querySelectorAll<HTMLElement>(Player.selector("component"));

    components.forEach((component) => {
      const player = new Player(component);
      // Show controls initially when video is paused or hasn't started yet
      player.showControls();
    });
  }

  protected static readonly attributeSelector = Selector.attr<PlayerElement>(this.attr.element);
  public static readonly selector = Selector.instance<PlayerElement>(
    this.attributeSelector,
    this.attr,
  );
  public static readonly select = Selector.select<PlayerElement>(this.selector);
  public static readonly selectAll = Selector.selectAll<PlayerElement>(this.selector);

  public selector(element: PlayerElement, global: boolean = false): string {
    return global ? Player.selector(element, this.id) : Player.selector(element);
  }

  public select<T extends Element = HTMLElement>(
    element: PlayerElement,
    global: boolean = false,
  ): T {
    const selector = this.selector(element, global);
    return (
      global ? document.querySelector(selector) : this.component.querySelector(selector)
    ) as T;
  }

  public selectAll<T extends Element = HTMLElement>(
    element: PlayerElement,
    global: boolean = false,
  ): NodeListOf<T> {
    const selector = this.selector(element, global);
    return (
      global ? document.querySelectorAll(selector) : this.component.querySelectorAll(selector)
    ) as NodeListOf<T>;
  }

  public initEventListeners() {
    this.video.addEventListener("pause", this.showControls.bind(this));

    // Add event listener for mouse events to show/hide controls
    this.component.addEventListener("mouseenter", this.showControls.bind(this)); // Show controls on hover
    this.component.addEventListener("mouseleave", () => {
      if (!this.video.paused) {
        this.hideControls(); // Hide controls only if the video is playing
      }
    });

    // Add event listeners
    this.playButton?.addEventListener("click", this.togglePlay.bind(this));
    this.muteButton?.addEventListener("click", this.toggleMute.bind(this));
  }

  public showControls() {
    this.controls ? (this.controls.style.opacity = "1") : null;
  }

  public hideControls() {
    this.controls ? (this.controls.style.opacity = "0") : null;
  }

  public play() {
    this.video.play();
    this.playState.classList.add("hide"); // Hide play button
    this.pauseState.classList.remove("hide"); // Show pause button
  }

  public pause() {
    this.video.pause();
    this.playState.classList.remove("hide"); // Show play button
    this.pauseState.classList.add("hide"); // Hide pause button
    this.showControls();
  }

  // Function to toggle play/pause
  public togglePlay() {
    // Toggle video play/pause
    if (this.video.paused) {
      this.play();
    } else {
      this.pause();
    }
  }

  public mute() {
    this.video.muted = true;
    this.muteState.classList.add("hide");
    this.unmuteState.classList.remove("hide");
  }

  public unmute() {
    this.video.muted = false;
    this.muteState.classList.remove("hide");
    this.unmuteState.classList.add("hide");
  }

  public toggleMute() {
    // Toggle video mute/unmute
    if (this.video.muted) {
      this.unmute();
    } else {
      this.mute();
    }
  }
}
