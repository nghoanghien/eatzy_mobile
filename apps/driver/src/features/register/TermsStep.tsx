import React from "react";
import { Text, View } from "react-native";
import { Card, InfoRow } from "@repo/app-ui/kit";
import { Bike, Check, Landmark, MapPin, Phone, Pressable, User } from "@repo/ui";
import type { FormValues } from "@/shared/form/fields";
import type { RegisterStep } from "./steps";

const TERMS = [
  {
    id: "isAccurate",
    title: "Affidavit of Truth",
    text: "I certify that all the information that I have given here is accurate.",
  },
  {
    id: "isAgreed",
    title: "Global Partner Terms",
    text: "I have read and agree to the privacy policy and the partner agreement of Eatzy.",
  },
] as const;

export const isAgreed = (values: FormValues) => TERMS.every(({ id }) => values[id] === "yes");

interface TermsStepProps {
  step: RegisterStep;
  values: FormValues;
  onChange: (id: string, value: string) => void;
}

/** What was filled in, at a glance, and the two things to agree with. */
export function TermsStep({ step, values, onChange }: TermsStepProps) {
  return (
    <>
      <Card title={step.title} icon={step.icon}>
        <InfoRow icon={User} label="Name" value={values.fullName} />
        <InfoRow icon={Phone} label="Phone number" value={values.phone} />
        <InfoRow icon={MapPin} label="Address" value={`${values.address}, ${values.city}`} />
        <InfoRow icon={Bike} label="Vehicle" value={`${values.brand} ${values.model} · ${values.plate}`} />
        <InfoRow icon={Landmark} label="Payout to" value={`${values.bankName} · ${values.accountNumber}`} />
      </Card>
      {TERMS.map(({ id, title, text }) => {
        const isOn = values[id] === "yes";
        return (
          <Pressable
            key={id}
            onPress={() => onChange(id, isOn ? "" : "yes")}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isOn }}
            className={`flex-row items-start gap-4 rounded-[32px] border p-5 active:scale-[0.98] ${
              isOn ? "border-lime-200 bg-lime-50" : "border-gray-100 bg-white"
            }`}
          >
            <View
              className={`mt-0.5 h-7 w-7 items-center justify-center rounded-xl border-2 ${
                isOn ? "border-lime-500 bg-lime-500" : "border-gray-200 bg-white"
              }`}
            >
              {isOn ? <Check size={16} color="#FFFFFF" strokeWidth={4} /> : null}
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold tracking-tight text-[#1A1A1A]">{title}</Text>
              <Text className="mt-1 text-xs font-medium leading-[18px] text-gray-500">{text}</Text>
            </View>
          </Pressable>
        );
      })}
    </>
  );
}
