import React from "react";
import { View } from "react-native";
import { drawnAvatar, personPhoto, realPhoto } from "@repo/lib";
import { ImageWithFallback } from "@repo/ui";

interface AvatarProps {
  name?: string | null;
  uri?: string | null;
  gender?: string | null;
  /** A store gets the dark pattern of Eatzy when it has no picture, a person a drawing. */
  isStore?: boolean;
  size?: number;
  radius?: number;
}

/** The picture of a person or a store. */
export const Avatar = React.memo(function Avatar(props: AvatarProps) {
  const { name, uri, gender, isStore = false, size = 52, radius = 20 } = props;
  return (
    <View className="overflow-hidden bg-gray-100" style={{ width: size, height: size, borderRadius: radius }}>
      {isStore ? (
        <ImageWithFallback source={realPhoto(uri)} placeholderMode="vertical" containerClassName="w-full h-full" />
      ) : (
        <ImageWithFallback
          source={personPhoto(uri, name, gender)}
          fallbackSource={drawnAvatar(name, gender)}
          placeholderMode="avatar"
          containerClassName="w-full h-full rounded-none bg-gray-100"
        />
      )}
    </View>
  );
});
