import { requireOptionalNativeModule } from "expo";

/** What stands on the lock screen and in the Dynamic Island, or in the live notification of Android. */
export interface LiveCard {
  title: string;
  status: string;
  detail: string;
  /** Up to about eight letters, beside the camera. */
  short: string;
  /** Name of an SF Symbol. Android shows the icon of the app. */
  icon: string;
  step: number;
  /** 0 hides the steps. */
  steps: number;
  /** `#RRGGBB` */
  tint: string;
  /** Milliseconds since 1970: counts down in the place of `short`. */
  endsAt?: number;
  /** Opened by a tap. */
  url: string;
}

export interface News {
  /** A later one with the same id takes the place of the first. */
  id: string;
  title: string;
  body: string;
  url: string;
}

interface Subscription {
  remove: () => void;
}

export interface LiveOrderPhone {
  notify: (news: News) => Promise<void>;
  /** Says whether the card is there and shows this. */
  show: (app: string, card: LiveCard) => Promise<boolean>;
  end: (card: LiveCard | null, seconds: number) => Promise<void>;
  /** With `true` the app goes on in the background and hears `onTick` every few seconds. */
  setFollowing: (isFollowing: boolean) => void;
}

interface NativeLiveOrder extends LiveOrderPhone {
  /** Only on iOS, for notifications and the location; Android asks in the way of React Native. */
  askPermission?: () => Promise<boolean>;
  takeOpenedUrl?: () => string | null;
  /** Only on Android. The address of the phone, or `null` without Firebase or the services of Google. */
  startPush?: () => Promise<string | null>;
  stopPush?: () => void;
  /** Whether messages are told as well. */
  setPushChats?: (areWanted: boolean) => void;
  addListener(event: "onTick" | "onOpen", listener: () => void): Subscription;
  addListener(event: "onPushToken", listener: (event: { token: string }) => void): Subscription;
}

/** `null` in an app that was built without it, which then only tells the news on screen. */
export const nativeLiveOrder = requireOptionalNativeModule<NativeLiveOrder>("EatzyLiveOrder");
