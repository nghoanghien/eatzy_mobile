import React, { useState } from "react";
import { ChoiceField, DateField, ImageField, TextField } from "@repo/app-ui/kit";
import type { FormField, FormValues } from "./fields";
import { SelectField } from "./SelectField";

interface FormFieldsProps {
  fields: readonly FormField[];
  values: FormValues;
  issues: FormValues;
  onChange: (id: string, value: string) => void;
  /** Also of the fields that have not been touched. */
  showsAllIssues?: boolean;
}

/** The fields of a form one below the other, each with what is wrong with it once it has been used. */
export function FormFields({ fields, values, issues, onChange, showsAllIssues }: FormFieldsProps) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  return (
    <>
      {fields.map((field) => {
        const { id, label, hint, isOptional } = field;
        const touch = () => setTouched((all) => (all[id] ? all : { ...all, [id]: true }));
        const common = {
          label,
          hint,
          isRequired: !isOptional,
          error: showsAllIssues || touched[id] ? issues[id] : undefined,
        };
        const value = values[id] ?? "";
        const change = (next: string) => {
          onChange(id, next);
          if (field.kind !== "text") touch();
        };
        switch (field.kind) {
          case "text":
            return (
              <TextField
                key={id}
                {...common}
                value={value}
                onChangeText={change}
                onBlur={touch}
                placeholder={field.placeholder}
                keyboardType={field.keyboardType}
                autoCapitalize={field.autoCapitalize}
                maxLength={field.maxLength}
              />
            );
          case "choice":
            return <ChoiceField key={id} {...common} options={field.options} value={value} onChange={change} />;
          case "select":
            return (
              <SelectField
                key={id}
                {...common}
                options={field.options}
                placeholder={field.placeholder}
                value={value}
                onChange={change}
              />
            );
          case "date":
            return <DateField key={id} {...common} value={value} onChange={change} yearsAhead={field.yearsAhead} />;
          case "photo":
            return <ImageField key={id} {...common} uri={value} onChange={change} ratio={field.ratio} />;
        }
      })}
    </>
  );
}
