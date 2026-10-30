import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
} from "react-native";
import { X } from "lucide-react-native";
import { cn } from "../tailwind";

export interface DialogProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  dismissible?: boolean;
  maxWidth?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Dialog
 *
 * Centered modal dialog component designed for critical, high-friction confirmations
 * (e.g. SwipeToConfirm, Google Play policy disclosures, blocking destructive alerts).
 * Unlike BottomSheet, Dialog sits firmly in the center of the viewport to command
 * immediate user focus and prevent accidental swipe-down dismissals.
 */
export const Dialog: React.FC<DialogProps> = ({
  visible,
  onClose,
  title,
  description,
  children,
  dismissible = true,
  maxWidth = 400,
  className,
  style,
  testID,
}) => {
  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={dismissible ? onClose : undefined}
      statusBarTranslucent
    >
      <View
        className="flex-1 bg-black/80 items-center justify-center p-5"
        accessibilityViewIsModal={true}
      >
        <View
          testID={testID}
          className={cn(
            "w-full bg-dark-card border border-dark-border rounded-3xl p-6 shadow-2xl gap-4",
            className
          )}
          style={[{ maxWidth }, style]}
        >
          {(title || dismissible) && (
            <View className="flex-row items-center justify-between">
              {title ? (
                <Text className="text-white font-extrabold text-lg flex-1 pr-2">
                  {title}
                </Text>
              ) : (
                <View className="flex-1" />
              )}
              {dismissible && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Đóng hộp thoại"
                  activeOpacity={0.7}
                  onPress={onClose}
                  className="w-8 h-8 rounded-full bg-dark-surface border border-dark-border items-center justify-center"
                >
                  <X size={16} color="#9CA3AF" />
                </TouchableOpacity>
              )}
            </View>
          )}

          {description && (
            <Text className="text-gray-300 text-sm leading-relaxed">
              {description}
            </Text>
          )}

          {children}
        </View>
      </View>
    </Modal>
  );
};

export default Dialog;
