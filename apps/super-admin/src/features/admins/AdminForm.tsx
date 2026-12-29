import React, { useState } from "react";
import { View } from "react-native";
import { adminApi } from "@repo/api";
import { EMAIL, PASSWORD_LEAST, type AdminAccess, type NewAdmin } from "@repo/types";
import { UserPlus } from "@repo/ui";
import { Button, Sheet, TextField, type SheetState } from "@repo/app-ui/kit";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { tellIncomplete } from "@/shared/tell";
import { AccessFields } from "./AccessFields";

const NOTHING: AdminAccess = { isMain: false, areas: [] };

/** A new admin, with the password to begin with. */
export function AdminForm({ sheet }: { sheet: SheetState }) {
  const [access, setAccess] = useState(NOTHING);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [isChecked, setIsChecked] = useState(false);
  const { run: add, isPending } = useAdminMutation((admin: NewAdmin) => adminApi.add(admin), {
    refreshes: ["admin-admins"],
    success: { title: "Admin created", description: `${name.trim()} can log in now.` },
  });

  const missing = {
    name: name.trim() ? undefined : "Enter a name.",
    email: EMAIL.test(email.trim()) ? undefined : "Enter a valid email address.",
    password: password.length >= PASSWORD_LEAST ? undefined : `At least ${PASSWORD_LEAST} characters.`,
    areas: access.isMain || access.areas.length > 0 ? undefined : "Choose at least one page.",
  };
  const faults: Partial<typeof missing> = isChecked ? missing : {};

  const submit = async () => {
    if (Object.values(missing).some(Boolean)) {
      setIsChecked(true);
      tellIncomplete("Look for the fields in red.");
      return;
    }
    const isDone = await add({
      ...access,
      name: name.trim(),
      email: email.trim(),
      phoneNumber: phoneNumber.trim() || undefined,
      password,
    });
    if (isDone) sheet.close();
  };

  return (
    <Sheet
      sheet={sheet}
      title="New Admin"
      isForm
      footer={<Button label="Create admin" icon={UserPlus} isLoading={isPending} onPress={() => void submit()} />}
    >
      <View className="gap-3.5 px-1">
        <TextField
          label="Full name"
          isRequired
          value={name}
          onChangeText={setName}
          maxLength={120}
          autoCapitalize="words"
          error={faults.name}
        />
        <TextField
          label="Email"
          isRequired
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={200}
          error={faults.email}
          hint="They log in with it, and get a code there when they forget their password."
        />
        <TextField
          label="First password"
          isRequired
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          maxLength={72}
          error={faults.password}
          hint="Tell it to them. They can change it in their profile."
        />
        <TextField
          label="Phone number"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
          maxLength={25}
        />
        <AccessFields value={access} onChange={setAccess} error={faults.areas} />
      </View>
    </Sheet>
  );
}
