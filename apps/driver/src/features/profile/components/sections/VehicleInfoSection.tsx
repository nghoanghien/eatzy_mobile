import React from "react";
import { Linking, Platform, Text, View } from "react-native";
import {
  AlertCircle,
  Award,
  Bike,
  Camera,
  CheckCircle2,
  FileText,
  Hash,
  ImageWithFallback,
  MotiView,
  ShieldCheck,
} from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import type { DriverProfileWithKyc } from "../../data/mockProfileData";

function getBadgeStyle(status?: string) {
  switch (status) {
    case "APPROVED":
      return {
        container: "bg-lime-50 border-lime-100",
        text: "text-lime-600",
        iconColor: "#65A30D",
      };
    case "REJECTED":
      return {
        container: "bg-red-50 border-red-100",
        text: "text-red-500",
        iconColor: "#EF4444",
      };
    case "PENDING":
      return {
        container: "bg-orange-50 border-orange-100",
        text: "text-orange-500",
        iconColor: "#F97316",
      };
    default:
      return {
        container: "bg-gray-50 border-gray-100",
        text: "text-gray-400",
        iconColor: "#9CA3AF",
      };
  }
}

function getDocBadgeStyle(status?: string) {
  switch (status) {
    case "APPROVED":
      return { container: "bg-lime-50 border-lime-100", text: "text-lime-600" };
    case "REJECTED":
      return { container: "bg-red-50 border-red-100", text: "text-red-600" };
    case "PENDING":
      return { container: "bg-orange-50 border-orange-100", text: "text-orange-600" };
    default:
      return { container: "bg-slate-50 border-slate-100", text: "text-gray-400" };
  }
}

function getDocumentStatusText(status?: string) {
  switch (status) {
    case "APPROVED":
      return "Đã duyệt";
    case "REJECTED":
      return "Từ chối";
    case "PENDING":
      return "Đang chờ";
    default:
      return "Chưa có";
  }
}

function StatusIcon({ status, color }: { status?: string; color: string }) {
  if (status === "APPROVED") {
    return <CheckCircle2 size={14} color={color} />;
  }
  if (status === "PENDING") {
    return (
      <MotiView
        from={{ rotate: "0deg" }}
        animate={{ rotate: "360deg" }}
        transition={{ loop: true, type: "timing", duration: 2000 }}
      >
        <AlertCircle size={14} color={color} />
      </MotiView>
    );
  }
  return <AlertCircle size={14} color={color} />;
}

export default function VehicleInfoSection({ profile }: { profile: DriverProfileWithKyc }) {
  if (!profile?.vehicle_type && !profile?.vehicle_license_plate && !profile?.vehicle_brand) {
    return (
      <EmptyState
        icon={Bike}
        title="Vehicle Not Registered"
        description="You have not registered a transport vehicle or your vehicle information is being reviewed. Please contact support."
        buttonText="Contact Support"
        onButtonPress={() => void Linking.openURL("tel:19001234")}
        className="py-12"
      />
    );
  }

  const photoBadge = getBadgeStyle(profile.vehicle_photo_status);

  return (
    <MotiView
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      className="gap-6 pb-8 pt-2"
    >
      {/* Main Vehicle Card */}
      <View
        className="relative overflow-hidden rounded-[32px] bg-white border border-gray-100 p-5 gap-6"
        style={{ boxShadow: "0 8px 30px rgba(0,0,0,0.02)" }}
      >
        {/* Vehicle Image */}
        <View className="w-full aspect-[4/3] rounded-[24px] bg-slate-50 border-2 border-dashed border-gray-100 items-center justify-center gap-3 overflow-hidden relative">
          {profile.vehicle_photo ? (
            <ImageWithFallback
              src={profile.vehicle_photo}
              className="w-full h-full"
              contentFit="cover"
            />
          ) : (
            <>
              <View
                className="w-12 h-12 rounded-2xl bg-white items-center justify-center border border-gray-100"
                style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
              >
                <Camera size={24} color="#D1D5DB" />
              </View>
              <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                No vehicle photo
              </Text>
            </>
          )}

          <View
            className={`absolute top-3 right-3 px-2.5 py-1 rounded-xl border flex-row items-center gap-1.5 ${photoBadge.container}`}
            style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
          >
            <StatusIcon status={profile.vehicle_photo_status} color={photoBadge.iconColor} />
            <Text className={`text-[9px] font-bold uppercase tracking-tight ${photoBadge.text}`}>
              {profile.vehicle_photo_status || "Not verified"}
            </Text>
          </View>
        </View>

        {/* Vehicle Details Grid */}
        <View className="gap-1 w-full">
          <InfoGridItem
            icon={<Award size={14} color="#9CA3AF" />}
            label="Vehicle Type"
            value={profile.vehicle_type}
          />
          <InfoGridItem
            icon={<Hash size={14} color="#9CA3AF" />}
            label="License Plate"
            value={profile.vehicle_license_plate}
            isMono
          />
          <InfoGridItem
            icon={<FileText size={14} color="#9CA3AF" />}
            label="Brand & Model"
            value={`${profile.vehicle_brand || "Not updated"} ${profile.vehicle_model || ""}`.trim()}
          />
          <InfoGridItem
            icon={<View className="w-1.5 h-1.5 rounded-full bg-blue-400" />}
            label="Model & Year"
            value={`${profile.vehicle_model || "Not updated"} ${profile.vehicle_year ? `(${profile.vehicle_year})` : ""}`.trim()}
          />
        </View>
      </View>

      {/* Documents Grid */}
      <View className="gap-4">
        <Text className="text-sm font-bold text-gray-400 uppercase tracking-[0.15em] px-1">
          Giấy tờ pháp lý
        </Text>
        <View className="gap-4">
          <DocumentCard
            icon={<FileText size={20} color="#9CA3AF" />}
            title="Đăng ký xe (Cà vẹt)"
            status={profile.vehicle_registration_status}
            imageUrl={profile.vehicle_registration_image}
          />
          <DocumentCard
            icon={<ShieldCheck size={20} color="#9CA3AF" />}
            title="Bảo hiểm xe"
            status={profile.vehicle_insurance_status}
            imageUrl={profile.vehicle_insurance_image}
            expiry={profile.vehicle_insurance_expiry}
          />
        </View>
      </View>
    </MotiView>
  );
}

function InfoGridItem({
  icon,
  label,
  value,
  isMono,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  isMono?: boolean;
}) {
  return (
    <View className="bg-slate-50/50 p-4 rounded-2xl border border-transparent">
      <View className="flex-row items-center gap-2 mb-1.5">
        {icon}
        <Text className="text-[10px] uppercase font-bold text-gray-400">{label}</Text>
      </View>
      <Text
        className={`text-base font-bold text-[#1A1A1A] ${isMono ? "tracking-wider" : ""}`}
        style={isMono ? { fontFamily: Platform.select({ ios: "Menlo", android: "monospace" }) } : undefined}
      >
        {value || "Chưa cập nhật"}
      </Text>
    </View>
  );
}

function DocumentCard({
  icon,
  title,
  status,
  imageUrl,
  expiry,
}: {
  icon: React.ReactNode;
  title: string;
  status?: string;
  imageUrl?: string;
  expiry?: string;
}) {
  const badge = getDocBadgeStyle(status);

  return (
    <View
      className="bg-white rounded-[28px] p-5 border border-gray-100"
      style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.02)" }}
    >
      <View className="flex-row justify-between items-center mb-5">
        <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
          <View className="w-10 h-10 rounded-xl bg-slate-50 items-center justify-center shrink-0">
            {icon}
          </View>
          <Text className="font-bold text-[#1A1A1A] text-sm flex-1">{title}</Text>
        </View>
        <View className={`px-2.5 py-1 rounded-lg border shrink-0 ${badge.container}`}>
          <Text className={`text-[9px] font-bold uppercase tracking-tight ${badge.text}`}>
            {getDocumentStatusText(status)}
          </Text>
        </View>
      </View>

      <View className="aspect-video rounded-2xl bg-slate-50 border-2 border-dashed border-gray-100 overflow-hidden items-center justify-center gap-2">
        {imageUrl ? (
          <ImageWithFallback src={imageUrl} className="w-full h-full" contentFit="cover" />
        ) : (
          <>
            <Camera size={24} color="#D1D5DB" />
            <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Xem bản scan
            </Text>
          </>
        )}
      </View>

      {expiry ? (
        <View className="mt-4 pt-3 border-t border-gray-50 flex-row items-center justify-between">
          <Text className="text-[10px] font-bold text-gray-400 uppercase">Ngày hết hạn</Text>
          <Text className="text-xs font-bold text-gray-700">
            {new Date(expiry).toLocaleDateString("vi-VN")}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
