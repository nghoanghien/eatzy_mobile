import React, { useState } from "react";
import { View } from "react-native";
import { customerApi, userApi } from "@repo/api";
import type { ResCustomerProfileDTO } from "@repo/types";
import { Lock, Save, User, useSwipeConfirmation } from "@repo/ui";
import { Button } from "@/components/Button";
import { Card } from "@/components/Details";
import { DateField, TextField } from "@/components/Fields";
import { Sheet, type SheetState } from "@/components/Sheet";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { PlaceField } from "./PlaceField";

export function CustomerForm({ sheet, customer }: { sheet: SheetState; customer: ResCustomerProfileDTO }) {
  const { user } = customer;
  const [name, setName] = useState(user.name);
  const [hometown, setHometown] = useState(customer.hometown ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(customer.date_of_birth?.slice(0, 10) ?? "");
  const { confirm } = useSwipeConfirmation();
  const isFuture = !!dateOfBirth && Date.parse(dateOfBirth) > Date.now();

  const { run: save, isPending } = useAdminMutation(
    async () => {
      // The name belongs to the account, the rest to the profile
      await userApi.updateUser({ id: user.id, name: name.trim() });
      await customerApi.updateCustomer({ id: customer.id, dateOfBirth: dateOfBirth || null, hometown });
    },
    { refreshes: ["admin-customers"], success: { title: "Customer updated", description: name.trim() } },
  );

  const submit = () =>
    confirm({
      title: "Update the profile?",
      description: `The profile of ${user.name} will be replaced with what you entered.`,
      confirmText: "Slide to update",
      type: "success",
      onConfirm: async () => {
        if (await save(undefined)) sheet.close();
      },
    });

  return (
    <Sheet
      sheet={sheet}
      title="Edit Customer"
      isForm
      footer={
        <Button
          label="Save changes"
          icon={Save}
          isLoading={isPending}
          disabled={!name.trim() || isFuture}
          onPress={submit}
        />
      }
    >
      <Card title="Personal Info" icon={User}>
        <View className="gap-5">
          <TextField
            label="Full name"
            isRequired
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            error={name.trim() ? undefined : "Enter the full name"}
          />
          <DateField
            label="Date of birth"
            value={dateOfBirth}
            onChange={setDateOfBirth}
            canClear
            error={isFuture ? "The date of birth cannot be in the future" : undefined}
          />
          <PlaceField label="Hometown" value={hometown} onChange={setHometown} />
        </View>
      </Card>
      <Card title="Account" icon={Lock}>
        <View className="gap-5">
          <TextField label="Phone number" value={user.phoneNumber ?? ""} editable={false} />
          <TextField
            label="Email"
            value={user.email ?? ""}
            editable={false}
            hint="Only the customer can change the phone number and the email."
          />
        </View>
      </Card>
    </Sheet>
  );
}
