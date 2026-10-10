import React from "react";
import Mapbox from "./mapboxModule";

export interface RouteLineProps {
  /**
   * List of GeoJSON coordinates in [longitude, latitude] format
   */
  coordinates: [number, number][];
  /**
   * Unique identifier for the layer and source
   */
  id?: string;
  /**
   * Polyline stroke color (defaults to Eatzy primary brand green #06C167)
   */
  color?: string;
  /**
   * Polyline line width in pixels
   */
  width?: number;
  /**
   * Line opacity (0.0 - 1.0)
   */
  opacity?: number;
  /**
   * Whether to render a subtle dark casing under the route for contrast
   */
  withCasing?: boolean;
}

export const RouteLine: React.FC<RouteLineProps> = ({
  coordinates,
  id = "eatzy-route",
  color = "#06C167",
  width = 5,
  opacity = 0.95,
  withCasing = true,
}) => {
  if (!Mapbox || !coordinates || coordinates.length < 2) {
    return null;
  }

  const geojson: GeoJSON.FeatureCollection<GeoJSON.LineString> = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates,
        },
      },
    ],
  };

  if (withCasing) {
    return (
      <Mapbox.ShapeSource id={`${id}-source`} shape={geojson}>
        <Mapbox.LineLayer
          id={`${id}-casing`}
          style={{
            lineColor: "#050B08",
            lineWidth: width + 3,
            lineCap: "round",
            lineJoin: "round",
            lineOpacity: 0.35,
          }}
        />
        <Mapbox.LineLayer
          id={`${id}-line`}
          style={{
            lineColor: color,
            lineWidth: width,
            lineCap: "round",
            lineJoin: "round",
            lineOpacity: opacity,
          }}
        />
      </Mapbox.ShapeSource>
    );
  }

  return (
    <Mapbox.ShapeSource id={`${id}-source`} shape={geojson}>
      <Mapbox.LineLayer
        id={`${id}-line`}
        style={{
          lineColor: color,
          lineWidth: width,
          lineCap: "round",
          lineJoin: "round",
          lineOpacity: opacity,
        }}
      />
    </Mapbox.ShapeSource>
  );
};

export default RouteLine;
