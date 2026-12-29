import React from "react";
import { View } from "react-native";
import { FadeUp } from "@repo/app-ui";
import { Labelled, OptionCard } from "@repo/app-ui/kit";
import { GIVEN_AREAS, type AdminAccess } from "@repo/types";
import { AREAS } from "@/features/auth/access";
import { ACCESS_KINDS, toggleArea } from "./admins";

interface AccessFieldsProps {
  value: AdminAccess;
  onChange: (access: AdminAccess) => void;
  error?: string;
}

/** Main admin or not, and which pages. */
export const AccessFields = ({ value, onChange, error }: AccessFieldsProps) => (
  <View className="gap-3.5">
    <Labelled label="Role" isRequired>
      <View className="gap-2" accessibilityRole="radiogroup">
        {ACCESS_KINDS.map(({ isMain, label, does }) => (
          <OptionCard
            key={label}
            title={label}
            note={does}
            isOn={value.isMain === isMain}
            onPress={() => onChange({ ...value, isMain })}
          />
        ))}
      </View>
    </Labelled>
    {value.isMain ? null : (
      <FadeUp>
        <Labelled label="Pages" isRequired error={error}>
          <View className="gap-2">
            {GIVEN_AREAS.map((area) => (
              <OptionCard
                key={area}
                kind="many"
                title={AREAS[area].label}
                note={AREAS[area].does}
                isOn={value.areas.includes(area)}
                onPress={() => onChange({ ...value, areas: toggleArea(value.areas, area) })}
              />
            ))}
          </View>
        </Labelled>
      </FadeUp>
    )}
  </View>
);
