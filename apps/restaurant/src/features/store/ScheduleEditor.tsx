import React, { useState } from "react";
import { Switch, Text, View } from "react-native";
import { Button } from "@repo/ui";
import { StoreSelect } from "./StoreSelect";
import { Field, panel } from "../menu/MenuParts";
import { newStoreWeek } from "./draft";
import type { OpeningDay } from "./schedule";
export function ScheduleEditor({
  days,
  disabled,
  onChange,
}: {
  days?: OpeningDay[];
  disabled: boolean;
  onChange: (days: OpeningDay[]) => void;
}) {
  const [selected, setSelected] = useState(days?.[0]?.day ?? "");
  const day = days?.find((day) => day.day === selected) ?? days?.[0];
  const update = (patch: Partial<OpeningDay>) => {
    if (day && days)
      onChange(
        days.map((value) =>
          value.day === day.day ? { ...value, ...patch } : value,
        ),
      );
  };
  return (
    <View style={panel}>
      <Text style={{ fontSize: 20, fontWeight: "700" }}>Lịch hoạt động</Text>
      <Text>Lịch dành cho khách xem. Lưu lịch không tự mở/đóng nhận đơn.</Text>
      {!days?.length ? (
        <>
          <Text>
            Chưa có lịch chỉnh sửa được. Thông tin lịch đang lưu được giữ nguyên
            nếu bạn chỉ sửa phần khác.
          </Text>
          <Button
            variant="secondary"
            disabled={disabled}
            onPress={() => {
              const week = newStoreWeek();
              onChange(week);
              setSelected(week[0]!.day);
            }}
          >
            Thiết lập lịch tuần mới
          </Button>
        </>
      ) : (
        <>
          <View
            pointerEvents={disabled ? "none" : "auto"}
            style={{
              backgroundColor: "#1A1D24",
              padding: 12,
              borderRadius: 12,
            }}
          >
            <StoreSelect
              label="Ngày cần chỉnh sửa"
              selectedValue={day?.day}
              options={days.map((day) => ({ label: day.day, value: day.day }))}
              onSelect={setSelected}
            />
          </View>
          {day && (
            <>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text>
                  {day.day}: {day.isOpen ? "Có hoạt động" : "Nghỉ"}
                </Text>
                <Switch
                  accessibilityLabel={`Hoạt động ${day.day}`}
                  value={day.isOpen}
                  disabled={disabled}
                  onValueChange={(isOpen) => update({ isOpen })}
                />
              </View>
              {!day.isOpen && day.shifts.length > 0 && (
                <Text>Ca được giữ lại và không áp dụng khi ngày này nghỉ.</Text>
              )}
              {day.shifts.map((shift, index) => (
                <View
                  key={`${day.day}:${index}`}
                  style={{
                    borderWidth: 1,
                    borderColor: "#d1d5db",
                    padding: 12,
                    borderRadius: 12,
                    gap: 10,
                  }}
                >
                  <Field
                    label={`Giờ mở ca ${index + 1} (HH:mm)`}
                    value={shift.open}
                    placeholder="08:00"
                    editable={!disabled}
                    onChangeText={(open) =>
                      update({
                        shifts: day.shifts.map((value, slot) =>
                          slot === index ? { ...value, open } : value,
                        ),
                      })
                    }
                  />
                  <Field
                    label={`Giờ đóng ca ${index + 1} (HH:mm)`}
                    value={shift.close}
                    placeholder="22:00"
                    editable={!disabled}
                    onChangeText={(close) =>
                      update({
                        shifts: day.shifts.map((value, slot) =>
                          slot === index ? { ...value, close } : value,
                        ),
                      })
                    }
                  />
                  <Button
                    variant="secondary"
                    disabled={disabled}
                    onPress={() =>
                      update({
                        shifts: day.shifts.filter((_, slot) => slot !== index),
                      })
                    }
                  >
                    {`Bỏ ca ${index + 1}`}
                  </Button>
                </View>
              ))}
              <Button
                variant="secondary"
                disabled={disabled}
                onPress={() =>
                  update({ shifts: [...day.shifts, { open: "", close: "" }] })
                }
              >
                {`Thêm ca cho ${day.day}`}
              </Button>
            </>
          )}
        </>
      )}
    </View>
  );
}
