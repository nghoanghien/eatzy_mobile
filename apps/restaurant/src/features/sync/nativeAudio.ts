import { getSoundAsset, setMockExpoAudio } from "@repo/lib";
import type { AudioPlayer, AudioSource } from "expo-audio";

const players = new Set<AudioPlayer>();
let created = 0;

// Inject the real native engine through the existing public DI seam (named
// setMockExpoAudio in the shared package). Static require lets Metro bundle it.
export function installRestaurantAudio() {
  try {
    const audio: typeof import("expo-audio") = require("expo-audio");
    setMockExpoAudio({
      createAudioPlayer(source: unknown) {
        // The shared newOrder WAV is a 44-byte placeholder. Other sounds retain
        // their registry assets; Restaurant supplies only its kitchen chime.
        const asset =
          source === getSoundAsset("newOrder")
            ? require("../../../assets/sounds/new-order.wav")
            : source;
        const player = audio.createAudioPlayer(asset as AudioSource);
        players.add(player);
        created++;
        return {
          get playing() {
            return player.playing;
          },
          get loop() {
            return player.loop;
          },
          set loop(value: boolean) {
            player.loop = value;
          },
          get volume() {
            return player.volume;
          },
          set volume(value: number) {
            player.volume = value;
          },
          play: () => player.play(),
          pause: () => player.pause(),
          remove: () => {
            players.delete(player);
            player.remove();
          },
          release: () => player.release(),
        };
      },
      // The shared engine requests silent-mode playback/ducking/no background.
      setAudioModeAsync: () =>
        audio.setAudioModeAsync({
          playsInSilentMode: true,
          interruptionMode: "duckOthers",
          shouldPlayInBackground: false,
        }),
    });
    if (__DEV__)
      Object.assign(globalThis, {
        __EATZY_RESTAURANT_AUDIO__: () => ({
          created,
          active: players.size,
          playing: [...players].filter((player) => player.playing).length,
          players: [...players].map((player) => ({
            volume: player.volume,
            playing: player.playing,
            loop: player.loop,
          })),
        }),
      });
  } catch (error) {
    if (__DEV__)
      console.warn("[RestaurantAudio] Native engine unavailable.", error);
  }
}
