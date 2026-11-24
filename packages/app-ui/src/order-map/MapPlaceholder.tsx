import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import type { CameraPadding, LngLat } from "@repo/ui";
import { DeliveryPin, DriverPin, StorePin } from "./OrderMapPins";

interface MapPlaceholderProps {
  restaurant?: LngLat | null;
  customer?: LngLat | null;
  driver?: LngLat | null;
  padding: Required<CameraPadding>;
  /** Says that this is no real map. */
  caption?: string;
}

const ROADS =
  "M-20 90L140 40L420 120M-20 260L180 210L420 300M-20 420L150 400L420 470M-20 600L200 560L420 640M-20 760L160 740L420 800M60 -20L90 300L40 840M190 -20L170 330L230 840M320 -20L290 280L350 840";
const LANES =
  "M-20 170L420 210M-20 340L420 390M-20 510L420 560M-20 690L420 720M120 -20L130 840M250 -20L240 840M380 -20L330 840";

/** Drawn street map with the real relative positions, used while Mapbox has no access token. */
export function MapPlaceholder({
  restaurant,
  customer,
  driver,
  padding,
  caption = "Bản đồ minh hoạ",
}: MapPlaceholderProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const points = [restaurant, customer, driver].filter((point): point is LngLat => !!point);
  if (points.length === 0) points.push([0, 0]);
  const lngs = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  const minLng = Math.min(...lngs);
  const maxLat = Math.max(...lats);
  const spanLng = Math.max(...lngs) - minLng;
  const spanLat = maxLat - Math.min(...lats);
  const boxWidth = size.width - padding.left - padding.right;
  const boxHeight = size.height - padding.top - padding.bottom;
  const scale = Math.min(boxWidth / Math.max(spanLng, 0.0001), boxHeight / Math.max(spanLat, 0.0001));
  const place = ([lng, lat]: LngLat) => ({
    x: padding.left + (boxWidth - spanLng * scale) / 2 + (lng - minLng) * scale,
    y: padding.top + (boxHeight - spanLat * scale) / 2 + (maxLat - lat) * scale,
  });

  const from = restaurant ? place(restaurant) : null;
  const to = customer ? place(customer) : null;
  const bike = driver ? place(driver) : null;

  return (
    <View
      style={StyleSheet.absoluteFill}
      className="bg-[#EBE6E1] overflow-hidden"
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
    >
      {size.width > 0 && (
        <>
          <Svg width={size.width} height={size.height}>
            <Rect x={215} y={225} width={70} height={60} rx={8} fill="#B9E3A8" />
            <Rect x={62} y={430} width={90} height={62} rx={8} fill="#C6E8B6" />
            <Path d="M420 300C330 340 350 420 270 450S120 520 -20 640" stroke="#A5D3F2" strokeWidth={14} fill="none" />
            <Path d={LANES} stroke="#F8F6F4" strokeWidth={3} fill="none" />
            <Path d={ROADS} stroke="#FFFFFF" strokeWidth={8} fill="none" />
            {from && to ? (
              <>
                <Path
                  d={`M${from.x} ${from.y}L${to.x} ${to.y}`}
                  stroke="#1E40AF"
                  strokeOpacity={0.3}
                  strokeWidth={10}
                  strokeLinecap="round"
                />
                <Path
                  d={`M${from.x} ${from.y}L${to.x} ${to.y}`}
                  stroke="#2563EB"
                  strokeWidth={6}
                  strokeLinecap="round"
                />
              </>
            ) : null}
          </Svg>
          {to && (
            <View className="absolute" style={{ left: to.x - 20, top: to.y - 48 }}>
              <DeliveryPin />
            </View>
          )}
          {from && (
            <View className="absolute" style={{ left: from.x - 20, top: from.y - 48 }}>
              <StorePin />
            </View>
          )}
          {bike && (
            <View className="absolute" style={{ left: bike.x - 36, top: bike.y - 36 }}>
              <DriverPin />
            </View>
          )}
          <View
            className="absolute left-3 bg-white/90 border border-gray-200 px-2 py-1 rounded"
            style={{ top: padding.top - 34 }}
          >
            <Text className="text-xs text-[#1A1A1A]">{caption}</Text>
          </View>
        </>
      )}
    </View>
  );
}
