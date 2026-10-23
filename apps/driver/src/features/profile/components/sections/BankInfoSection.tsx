import React from "react";
import { Text, View } from "react-native";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Landmark,
  MotiView,
  ShieldCheck,
} from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import type { DriverProfileWithKyc } from "../../data/mockProfileData";

function getStatusBadge(status?: string) {
  switch (status) {
    case "APPROVED":
      return {
        container: "bg-lime-50 border-lime-100",
        text: "text-lime-500",
        iconColor: "#84CC16",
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

export default function BankInfoSection({ profile }: { profile: DriverProfileWithKyc }) {
  if (!profile?.bank_name && !profile?.bank_account_number) {
    return (
      <EmptyState
        icon={CreditCard}
        title="Chưa liên kết ngân hàng"
        description="Vui lòng cập nhật đầy đủ thông tin tài khoản ngân hàng để Eatzy có thể thực hiện thanh toán thu nhập cho bạn."
        buttonText="Thêm tài khoản ngay"
        onButtonPress={() => {}}
        className="py-12"
      />
    );
  }

  const badge = getStatusBadge(profile.bank_account_status);
  const maskedAccount = profile.bank_account_number
    ? profile.bank_account_number.replace(/\d(?=\d{4})/g, "•")
    : "•••• •••• •••• ••••";

  return (
    <MotiView
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      className="gap-6 pb-20"
    >
      {/* Premium Bank Card */}
      <View className="relative overflow-hidden rounded-[32px] bg-[#1A1A1A] p-6 border border-white/5">
        {/* Decorative Glow Accent */}
        <View className="absolute -bottom-10 -right-10 w-40 h-40 bg-lime-500/10 rounded-full" />

        <View className="relative z-10">
          <View className="flex-row items-start justify-between">
            <View className="flex-row items-center gap-3 flex-1 min-w-0">
              <View className="w-12 h-12 rounded-2xl bg-white/10 items-center justify-center border border-white/20 shrink-0">
                <Landmark size={24} color="#A3E635" />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-[9px] font-bold uppercase tracking-[0.2em] text-lime-300/60 mb-1">
                  Tên ngân hàng
                </Text>
                <Text className="text-lg font-bold uppercase text-white leading-tight">
                  {profile.bank_name || "CHƯA CẬP NHẬT"}
                </Text>
                <Text numberOfLines={1} className="text-[10px] text-white/40 font-medium max-w-[150px]">
                  {profile.bank_branch || "Chi nhánh chưa xác định"}
                </Text>
              </View>
            </View>
          </View>

          <View className="mt-20 gap-1">
            <Text className="text-[9px] font-bold uppercase tracking-[0.25em] text-white/30">
              Số tài khoản
            </Text>
            <Text className="text-xl font-anton tracking-[0.1em] text-white/90">
              {maskedAccount}
            </Text>
          </View>
        </View>

        {/* Verification Status Badge - Absolute Positioned matching web */}
        <View
          className={`absolute right-5 bottom-5 px-3 py-2 rounded-xl border flex-row items-center gap-1.5 z-20 ${badge.container}`}
        >
          <StatusIcon status={profile.bank_account_status} color={badge.iconColor} />
          <Text className={`text-[9px] font-bold uppercase tracking-tight ${badge.text}`}>
            {profile.bank_account_status || "CHƯA XÁC THỰC"}
          </Text>
        </View>
      </View>

      {/* Additional Bank Details */}
      <View className="gap-4">
        <DetailItem
          icon={<Building2 size={18} color="#9CA3AF" />}
          label="Chi nhánh"
          value={profile.bank_branch}
        />
        <DetailItem
          icon={<FileText size={18} color="#9CA3AF" />}
          label="Mã số thuế"
          value={profile.tax_code}
        />
      </View>

      {/* Security Tip */}
      <View className="bg-lime-50/50 rounded-[32px] p-5 border border-lime-100/50 flex-row gap-4 items-start">
        <View
          className="w-10 h-10 rounded-2xl bg-white items-center justify-center shrink-0"
          style={{ boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}
        >
          <ShieldCheck size={20} color="#65A30D" />
        </View>
        <View className="flex-1 gap-1">
          <Text className="text-sm font-bold text-lime-900 font-anton uppercase tracking-tight">
            Bảo mật thông tin
          </Text>
          <Text className="text-[11px] text-lime-700/70 leading-relaxed font-medium">
            Thông tin ngân hàng của bạn được mã hóa và bảo mật tuyệt đối. Chúng tôi chỉ sử dụng thông tin này để chuyển tiền thu nhập định kỳ cho bạn.
          </Text>
        </View>
      </View>
    </MotiView>
  );
}

function DetailItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
}) {
  return (
    <View className="bg-white rounded-[28px] p-5 border border-gray-100 flex-row items-center gap-4">
      <View className="w-12 h-12 rounded-2xl bg-slate-50 items-center justify-center shrink-0">
        {icon}
      </View>
      <View className="flex-1 min-w-0">
        <Text className="text-[10px] uppercase font-bold text-gray-400 mb-0.5 tracking-widest">
          {label}
        </Text>
        <Text numberOfLines={1} className="text-base font-bold text-[#1A1A1A] max-w-[180px]">
          {value || "Chưa cập nhật"}
        </Text>
      </View>
    </View>
  );
}
