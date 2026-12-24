import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import {
  Check,
  Edit3,
  Mail,
  MapPin,
  MotiView,
  Phone,
  ShieldCheck,
  User,
  X,
  haptic,
  toast,
} from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import type { DriverProfileWithKyc } from "../../data/mockProfileData";
import { useDriverProfile } from "../../hooks/useDriverProfile";

const GENDER_OPTIONS = [
  { label: "Nam", value: "MALE" },
  { label: "Nữ", value: "FEMALE" },
  { label: "Khác", value: "OTHER" },
] as const;

function formatGenderLabel(gender?: string) {
  const g = gender?.toUpperCase();
  if (g === "MALE" || g === "NAM") return "Nam";
  if (g === "FEMALE" || g === "NỮ") return "Nữ";
  if (g === "OTHER" || g === "KHÁC") return "Khác";
  return "Chưa cập nhật";
}

export default function PersonalInfoSection({ profile }: { profile: DriverProfileWithKyc }) {
  const { updateProfile, isUpdating } = useDriverProfile();

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: profile?.user?.name || "",
    phone: profile?.user?.phoneNumber || "",
    gender: profile?.user?.gender || "",
    address: profile?.user?.address || "",
  });

  useEffect(() => {
    setFormData({
      name: profile?.user?.name || "",
      phone: profile?.user?.phoneNumber || "",
      gender: profile?.user?.gender || "",
      address: profile?.user?.address || "",
    });
  }, [profile]);

  if (!profile?.user?.name && !profile?.user?.email) {
    return (
      <EmptyState
        icon={User}
        title="Dữ liệu bị trống"
        description="Không tìm thấy thông tin định danh của tài khoản này. Vui lòng thử đăng nhập lại hoặc liên hệ quản trị viên."
        className="py-12"
      />
    );
  }

  const handleCancel = () => {
    haptic.selection();
    setFormData({
      name: profile?.user?.name || "",
      phone: profile?.user?.phoneNumber || "",
      gender: profile?.user?.gender || "",
      address: profile?.user?.address || "",
    });
    setIsEditing(false);
  };

  const handleUpdate = () => {
    const hasChanges =
      formData.name !== (profile?.user?.name || "") ||
      formData.phone !== (profile?.user?.phoneNumber || "") ||
      formData.gender !== (profile?.user?.gender || "") ||
      formData.address !== (profile?.user?.address || "");

    if (!hasChanges) {
      toast.warning("Không có thay đổi", {
        description: "Bạn chưa chỉnh sửa thông tin nào để lưu.",
      });
      setIsEditing(false);
      return;
    }

    haptic.medium();
    updateProfile(
      {
        id: profile.id,
        user: {
          ...profile.user,
          name: formData.name,
          phoneNumber: formData.phone,
          gender: formData.gender,
          address: formData.address,
        },
      },
      {
        onSuccess: () => setIsEditing(false),
      }
    );
  };

  const fieldCardClass = isEditing
    ? "bg-slate-50 border-2 border-dashed border-gray-200"
    : "bg-slate-50 border-2 border-transparent";
  const insetShadowStyle = { boxShadow: "inset 0 0 20px rgba(0,0,0,0.03)" };

  return (
    <MotiView
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      className="gap-6 pb-8 pt-2"
    >
      {/* Main Info Fields */}
      <View className="gap-5 px-1">
        {/* Full Name */}
        <View>
          <Text className="text-[10px] uppercase font-bold text-gray-400 mb-1.5 px-1 tracking-widest">
            Họ và tên
          </Text>
          {isEditing ? (
            <View
              style={insetShadowStyle}
              className={`flex-row items-center gap-3 px-5 rounded-[24px] h-14 ${fieldCardClass}`}
            >
              <User size={18} color="#9CA3AF" />
              <TextInput
                value={formData.name}
                onChangeText={(text) => setFormData((prev) => ({ ...prev, name: text }))}
                placeholder="Nhập họ và tên"
                placeholderTextColor="#D1D5DB"
                className="flex-1 text-base font-bold text-[#1A1A1A] py-0"
              />
            </View>
          ) : (
            <View
              style={insetShadowStyle}
              className={`flex-row items-center gap-4 px-5 rounded-[24px] h-14 ${fieldCardClass}`}
            >
              <User size={20} color="#9CA3AF" />
              <Text numberOfLines={1} className="flex-1 text-[#1A1A1A] font-bold text-base">
                {profile.user.name}
              </Text>
            </View>
          )}
        </View>

        {/* Phone Number */}
        <View>
          <Text className="text-[10px] uppercase font-bold text-gray-400 mb-1.5 px-1 tracking-widest">
            Số điện thoại
          </Text>
          {isEditing ? (
            <View
              style={insetShadowStyle}
              className={`flex-row items-center gap-3 px-5 rounded-[24px] h-14 ${fieldCardClass}`}
            >
              <Phone size={18} color="#9CA3AF" />
              <TextInput
                value={formData.phone}
                onChangeText={(text) => setFormData((prev) => ({ ...prev, phone: text }))}
                placeholder="Nhập số điện thoại"
                placeholderTextColor="#D1D5DB"
                keyboardType="phone-pad"
                className="flex-1 text-base font-bold text-[#1A1A1A] py-0"
              />
            </View>
          ) : (
            <View
              style={insetShadowStyle}
              className={`flex-row items-center gap-4 px-5 rounded-[24px] h-14 ${fieldCardClass}`}
            >
              <Phone size={20} color="#9CA3AF" />
              <Text numberOfLines={1} className="flex-1 text-[#1A1A1A] font-bold text-base">
                {profile.user.phoneNumber || "Chưa cập nhật"}
              </Text>
            </View>
          )}
        </View>

        {/* Email (Readonly) */}
        <View>
          <Text className="text-[10px] uppercase font-bold text-gray-400 mb-1.5 px-1 tracking-widest">
            Email
          </Text>
          <View
            style={insetShadowStyle}
            className="flex-row items-center gap-4 px-5 rounded-[24px] bg-slate-50 border-2 border-transparent h-14"
          >
            <Mail size={20} color="#9CA3AF" />
            <Text numberOfLines={1} className="flex-1 text-gray-500 font-bold text-base">
              {profile.user.email}
            </Text>
            <ShieldCheck size={16} color="#84CC16" />
          </View>
        </View>

        {/* Gender Selection */}
        <View>
          <Text className="text-[10px] uppercase font-bold text-gray-400 mb-1.5 px-1 tracking-widest">
            Giới tính
          </Text>
          {isEditing ? (
            <View
              style={insetShadowStyle}
              className="flex-row bg-slate-50 p-1 rounded-[24px] border-2 border-dashed border-gray-200 h-14 items-center"
            >
              {GENDER_OPTIONS.map((option) => {
                const isActive = formData.gender?.toUpperCase() === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      haptic.selection();
                      setFormData((prev) => ({ ...prev, gender: option.value }));
                    }}
                    className={`flex-1 h-full rounded-2xl items-center justify-center ${
                      isActive ? "bg-white border border-black/5" : ""
                    }`}
                    style={
                      isActive
                        ? { boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }
                        : undefined
                    }
                  >
                    <Text
                      className={`text-xs font-bold ${
                        isActive ? "text-black" : "text-gray-400"
                      }`}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View
              style={insetShadowStyle}
              className="flex-row items-center gap-4 px-5 rounded-[24px] bg-slate-50 border-2 border-transparent h-14"
            >
              <View className="w-7 h-7 rounded-lg bg-white items-center justify-center border border-slate-100">
                <User size={16} color="#9CA3AF" />
              </View>
              <Text className="text-[#1A1A1A] font-bold text-base">
                {formatGenderLabel(profile.user.gender)}
              </Text>
            </View>
          )}
        </View>

        {/* Address */}
        <View>
          <Text className="text-[10px] uppercase font-bold text-gray-400 mb-1.5 px-1 tracking-widest">
            Địa chỉ liên hệ
          </Text>
          {isEditing ? (
            <View
              style={insetShadowStyle}
              className={`flex-row items-start gap-3 p-5 rounded-[28px] min-h-[112px] ${fieldCardClass}`}
            >
              <View className="mt-0.5">
                <MapPin size={18} color="#9CA3AF" />
              </View>
              <TextInput
                value={formData.address}
                onChangeText={(text) => setFormData((prev) => ({ ...prev, address: text }))}
                placeholder="Nhập địa chỉ liên hệ"
                placeholderTextColor="#D1D5DB"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                className="flex-1 text-base font-bold text-[#1A1A1A] leading-6 py-0"
              />
            </View>
          ) : (
            <View
              style={insetShadowStyle}
              className="flex-row items-start gap-4 p-5 rounded-[28px] bg-slate-50 border-2 border-transparent min-h-[100px]"
            >
              <View className="mt-0.5">
                <MapPin size={22} color="#9CA3AF" />
              </View>
              <Text className="flex-1 text-[#1A1A1A] font-bold text-base leading-6">
                {profile.user.address || "Chưa cập nhật địa chỉ liên hệ"}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Action Buttons */}
      <View className="px-1 pt-4">
        <View className="flex-row items-center gap-3 w-full max-w-[448px] self-center">
          {isEditing ? (
            <>
              <Pressable
                onPress={handleUpdate}
                disabled={isUpdating}
                className={`flex-1 px-6 py-3.5 bg-[#1A1A1A] rounded-[20px] flex-row items-center justify-center gap-3 active:scale-[0.95] ${
                  isUpdating ? "opacity-50" : ""
                }`}
                style={{ boxShadow: "0 10px 24px rgba(0,0,0,0.18)" }}
              >
                {isUpdating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Check size={18} color="#FFFFFF" strokeWidth={3} />
                )}
                <Text className="text-white font-bold text-sm uppercase tracking-tight">
                  Lưu thay đổi
                </Text>
              </Pressable>
              <Pressable
                onPress={handleCancel}
                className="w-[52px] h-[52px] bg-white border-2 border-slate-100 rounded-[20px] items-center justify-center active:scale-[0.95]"
                style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
              >
                <X size={20} color="#9CA3AF" />
              </Pressable>
            </>
          ) : (
            <Pressable
              onPress={() => {
                haptic.selection();
                setIsEditing(true);
              }}
              className="w-full px-6 py-4 bg-white border-2 border-slate-100 rounded-[20px] flex-row items-center justify-center gap-3 active:scale-[0.95]"
              style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
            >
              <Edit3 size={16} color="#1A1A1A" strokeWidth={3} />
              <Text className="text-[#1A1A1A] font-bold text-sm uppercase tracking-tight">
                Chỉnh sửa hồ sơ
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </MotiView>
  );
}
