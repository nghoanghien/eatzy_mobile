import { useRef, useCallback } from "react";
import {
  TextInput,
  ReturnKeyTypeOptions,
  NativeSyntheticEvent,
  TextInputSubmitEditingEventData,
} from "react-native";

export interface FocusChainOptions {
  returnKeyType?: ReturnKeyTypeOptions;
  onSubmitEditing?: (e: NativeSyntheticEvent<TextInputSubmitEditingEventData>) => void;
  blurOnSubmit?: boolean;
}

export interface FocusFieldProps {
  ref: (element: TextInput | null) => void;
  returnKeyType: ReturnKeyTypeOptions;
  blurOnSubmit: boolean;
  onSubmitEditing: (e: NativeSyntheticEvent<TextInputSubmitEditingEventData>) => void;
}

/**
 * useFocusChain
 *
 * Hook to coordinate sequential input focusing across multi-field forms.
 * Automatically wires:
 * - returnKeyType="next" on intermediate fields, "done" on the final field.
 * - blurOnSubmit=false on intermediate fields to prevent keyboard flicker.
 * - onSubmitEditing advances focus to the next input via ref.
 *
 * @example
 * ```tsx
 * const { getFocusProps } = useFocusChain(["email", "password"] as const);
 * <InputField label="Email" {...getFocusProps("email")} />
 * <InputField label="Password" {...getFocusProps("password", { onSubmitEditing: handleLogin })} />
 * ```
 */
export function useFocusChain<T extends string = string>(keys?: readonly T[] | number) {
  const refsMap = useRef<Map<string | number, TextInput>>(new Map());

  const register = useCallback((id: string | number) => {
    return {
      ref: (element: TextInput | null) => {
        if (element) {
          refsMap.current.set(id, element);
        } else {
          refsMap.current.delete(id);
        }
      },
    };
  }, []);

  const focusField = useCallback((id: string | number) => {
    const target = refsMap.current.get(id);
    target?.focus();
  }, []);

  const getFocusProps = useCallback(
    (id: T | number, options?: FocusChainOptions): FocusFieldProps => {
      let isLast = false;
      let nextId: string | number | null = null;

      if (Array.isArray(keys)) {
        const index = (keys as readonly (string | number)[]).indexOf(id);
        if (index !== -1) {
          isLast = index === keys.length - 1;
          nextId = isLast ? null : keys[index + 1];
        }
      } else if (typeof keys === "number") {
        const index = Number(id);
        isLast = index >= keys - 1;
        nextId = isLast ? null : index + 1;
      }

      const defaultReturnKey: ReturnKeyTypeOptions = isLast ? "done" : "next";
      const returnKeyType = options?.returnKeyType || defaultReturnKey;
      const blurOnSubmit = options?.blurOnSubmit ?? isLast;

      return {
        ref: (element: TextInput | null) => {
          if (element) {
            refsMap.current.set(id, element);
          } else {
            refsMap.current.delete(id);
          }
        },
        returnKeyType,
        blurOnSubmit,
        onSubmitEditing: (e: NativeSyntheticEvent<TextInputSubmitEditingEventData>) => {
          if (nextId !== null) {
            focusField(nextId);
          }
          options?.onSubmitEditing?.(e);
        },
      };
    },
    [keys, focusField]
  );

  return {
    register,
    focusField,
    focusNext: focusField,
    getFocusProps,
  };
}

export default useFocusChain;
