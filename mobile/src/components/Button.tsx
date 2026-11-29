import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Pressable,
  Text,
  type ViewStyle,
} from "react-native";

import { DESIGN, MIN_TOUCH_TARGET, RAISED_SURFACE } from "@/constants/design";

type ButtonVariant = "primary" | "secondary" | "danger";

interface ButtonProps {
  text: string;
  className?: string;
  fullWidth?: boolean;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: ButtonVariant;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export function Button({
  text,
  className,
  fullWidth = true,
  onPress,
  disabled,
  loading = false,
  variant = "primary",
  accessibilityLabel = text,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = useState(false);
  const unavailable = disabled || loading;
  const variantStyle: ViewStyle = variant === "primary"
    ? { backgroundColor: DESIGN.colors.brand, borderColor: DESIGN.colors.brandPressed }
    : variant === "secondary"
      ? { backgroundColor: DESIGN.colors.surface, borderColor: DESIGN.colors.border }
      : { backgroundColor: DESIGN.colors.error, borderColor: DESIGN.colors.dangerPressed };
  const textColor = variant === "secondary" ? DESIGN.colors.brand : DESIGN.colors.surface;
  const loadingColor = unavailable ? DESIGN.colors.disabledText : textColor;
  const pressedStyle: ViewStyle | undefined = unavailable
    ? undefined
    : variant === "secondary"
      ? { backgroundColor: DESIGN.colors.selected }
      : variant === "danger"
        ? { backgroundColor: DESIGN.colors.dangerPressed }
        : { backgroundColor: DESIGN.colors.brandPressed };

  const animateTo = (value: number) => {
    if (reduceMotion) return;
    Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 24, bounciness: 4 }).start();
  };

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <Animated.View
      className={className}
      style={{
        ...(fullWidth ? { width: "100%" } : {}),
        transform: [{ scale: reduceMotion ? 1 : scale }],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: unavailable, busy: loading }}
        testID={testID}
        onPress={onPress}
        onPressIn={() => {
          if (!unavailable) animateTo(0.97);
        }}
        onPressOut={() => animateTo(1)}
        disabled={unavailable}
        style={({ pressed }) => [
          {
            width: fullWidth ? "100%" : undefined,
            minHeight: MIN_TOUCH_TARGET + 4,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            columnGap: 8,
            borderRadius: DESIGN.radius.control,
            borderWidth: 1,
            borderBottomWidth: 4,
            paddingHorizontal: 16,
            paddingVertical: 12,
            opacity: 1,
            ...RAISED_SURFACE,
          },
          variantStyle,
          unavailable
            ? {
                backgroundColor: DESIGN.colors.disabled,
                borderColor: DESIGN.colors.border,
                borderBottomColor: DESIGN.colors.border,
                elevation: 0,
                shadowOpacity: 0,
              }
            : pressed
              ? { ...pressedStyle, elevation: 1 }
              : undefined,
        ]}
      >
        {loading ? <ActivityIndicator color={loadingColor} /> : null}
        <Text
          className="font-button text-center"
          style={{
            color: unavailable ? DESIGN.colors.disabledText : textColor,
          }}
        >
          {text}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export default Button;
