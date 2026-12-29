import React, { useState } from "react";
import { View } from "react-native";
import { sileo } from "@repo/app-ui";
import { Button, Labelled, OptionCard, Sheet, TextField, type SheetState } from "@repo/app-ui/kit";
import { useSwipeConfirmation } from "@repo/ui";
import { ROLES } from "@/features/auth/access";
import { restaurantApi } from "@/services/restaurant-api";
import {
  EMAIL,
  PASSWORD_LEAST,
  STAFF_ROLES,
  type StaffChange,
  type StaffMember,
  type StaffRole,
} from "@/services/restaurant-api/staff";
import { tellFailure, tellIncomplete } from "@/shared/tell";
import type { StaffWrite } from "./useStaff";

interface StaffSheetProps {
  sheet: SheetState;
  /** None for somebody new. */
  member?: StaffMember;
  write: StaffWrite;
}

export const StaffSheet = ({ sheet, member, write }: StaffSheetProps) =>
  member ? <MemberSheet sheet={sheet} member={member} write={write} /> : <NewSheet sheet={sheet} write={write} />;

function NewSheet({ sheet, write }: Omit<StaffSheetProps, "member">) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("CASHIER");
  const [isChecked, setIsChecked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const missing = {
    name: name.trim() ? undefined : "Enter a name.",
    email: EMAIL.test(email.trim()) ? undefined : "Enter a valid email address.",
    password: password.length >= PASSWORD_LEAST ? undefined : `At least ${PASSWORD_LEAST} characters.`,
  };
  const faults: Partial<typeof missing> = isChecked ? missing : {};

  const add = async () => {
    if (Object.values(missing).some(Boolean)) {
      setIsChecked(true);
      tellIncomplete("Look for the fields in red.");
      return;
    }
    setIsSaving(true);
    try {
      await write(() => restaurantApi.staff.add({ name, email, phoneNumber, password, role }));
      sheet.close();
      sileo.success({ title: "Account created", description: `${name.trim()} can log in now.` });
    } catch (error) {
      tellFailure("Could not create the account", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Sheet
      sheet={sheet}
      title="New staff"
      isForm
      footer={<Button label="Create account" isLoading={isSaving} onPress={() => void add()} />}
    >
      <View className="gap-3.5 px-1">
        <RoleField value={role} onChange={setRole} />
        <TextField
          label="Name"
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
          label="Phone"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
          maxLength={25}
        />
      </View>
    </Sheet>
  );
}

function MemberSheet({ sheet, member, write }: StaffSheetProps & { member: StaffMember }) {
  const { confirm } = useSwipeConfirmation();
  const [role, setRole] = useState(member.role);
  const [isSaving, setIsSaving] = useState(false);
  const name = member.name || member.email || "This account";

  const change = async (data: StaffChange, title: string, description: string) => {
    setIsSaving(true);
    try {
      await write(() => restaurantApi.staff.change(member.id, data));
      sheet.close();
      sileo.success({ title, description });
    } catch (error) {
      tellFailure("Could not change the account", error);
    } finally {
      setIsSaving(false);
    }
  };
  const lock = () =>
    confirm(
      member.isActive
        ? {
            title: `Lock ${name}?`,
            description: "They are signed out at once and cannot log in until you unlock the account.",
            confirmText: "Slide to lock",
            type: "danger",
            onConfirm: () => change({ isActive: false }, "Account locked", name),
          }
        : {
            title: `Unlock ${name}?`,
            description: `They can log in again as ${ROLES[member.role].label.toLowerCase()}.`,
            confirmText: "Slide to unlock",
            type: "success",
            onConfirm: () => change({ isActive: true }, "Account unlocked", name),
          },
    );

  return (
    <Sheet
      sheet={sheet}
      title={member.name || "Staff"}
      subtitle={member.email}
      height="70%"
      footer={
        <>
          <Button
            look={member.isActive ? "danger" : "plain"}
            label={member.isActive ? "Lock" : "Unlock"}
            disabled={isSaving}
            onPress={lock}
          />
          <Button
            label="Save role"
            disabled={role === member.role}
            isLoading={isSaving}
            onPress={() => void change({ role }, "Role saved", `${name} is ${ROLES[role].label.toLowerCase()} now.`)}
          />
        </>
      }
    >
      <View className="gap-3.5 px-1">
        <RoleField value={role} onChange={setRole} />
        {member.phoneNumber ? <TextField label="Phone" value={member.phoneNumber} editable={false} /> : null}
      </View>
    </Sheet>
  );
}

const RoleField = ({ value, onChange }: { value: StaffRole; onChange: (role: StaffRole) => void }) => (
  <Labelled label="Role" isRequired>
    <View className="gap-2" accessibilityRole="radiogroup">
      {STAFF_ROLES.map((role) => (
        <OptionCard
          key={role}
          title={ROLES[role].label}
          note={ROLES[role].does}
          isOn={role === value}
          onPress={() => onChange(role)}
        />
      ))}
    </View>
  </Labelled>
);
