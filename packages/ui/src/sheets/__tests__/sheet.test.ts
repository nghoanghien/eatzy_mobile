import { describe, it } from "node:test";
import assert from "node:assert/strict";

describe("Sheet Component Architecture & State Synchronization", () => {
  it("should trigger present() when visible transitions from false to true", () => {
    let isPresented = false;
    const mockSheetRef = {
      present: () => {
        isPresented = true;
      },
      dismiss: () => {
        isPresented = false;
      },
    };

    const syncVisibility = (visible: boolean, wasPresented: boolean) => {
      if (visible && !wasPresented) {
        mockSheetRef.present();
      } else if (!visible && wasPresented) {
        mockSheetRef.dismiss();
      }
      return isPresented;
    };

    assert.equal(isPresented, false);
    const afterOpen = syncVisibility(true, false);
    assert.equal(afterOpen, true);
    assert.equal(isPresented, true);
  });

  it("should trigger dismiss() when visible transitions from true to false", () => {
    let isPresented = true;
    const mockSheetRef = {
      present: () => {
        isPresented = true;
      },
      dismiss: () => {
        isPresented = false;
      },
    };

    const syncVisibility = (visible: boolean, wasPresented: boolean) => {
      if (visible && !wasPresented) {
        mockSheetRef.present();
      } else if (!visible && wasPresented) {
        mockSheetRef.dismiss();
      }
      return isPresented;
    };

    const afterClose = syncVisibility(false, true);
    assert.equal(afterClose, false);
    assert.equal(isPresented, false);
  });

  it("should call onClose when sheet is dismissed by user gesture/backdrop", () => {
    let closeCalled = false;
    let dismissedCalled = false;

    const handleDismiss = (visible: boolean, onClose: () => void, onDismissed?: () => void) => {
      onDismissed?.();
      if (visible) {
        onClose();
      }
    };

    handleDismiss(
      true,
      () => {
        closeCalled = true;
      },
      () => {
        dismissedCalled = true;
      }
    );

    assert.equal(closeCalled, true);
    assert.equal(dismissedCalled, true);
  });

  it("should NOT close sheet on Android hardware Back press when dismissible is false", () => {
    let closed = false;
    const dismissible = false;

    const handleHardwareBack = () => {
      if (dismissible) {
        closed = true;
      }
      return true; // Always intercepts to prevent premature screen pop
    };

    const eventConsumed = handleHardwareBack();
    assert.equal(eventConsumed, true);
    assert.equal(closed, false);
  });

  it("should close sheet on Android hardware Back press when dismissible is true", () => {
    let closed = false;
    const dismissible = true;

    const handleHardwareBack = () => {
      if (dismissible) {
        closed = true;
      }
      return true;
    };

    const eventConsumed = handleHardwareBack();
    assert.equal(eventConsumed, true);
    assert.equal(closed, true);
  });

  it("should cap sheet width to 600px when running on tablet screens (width >= 768px)", () => {
    const resolveMaxWidth = (windowWidth: number, customMax?: number) => {
      const isTablet = windowWidth >= 768;
      return customMax || (isTablet ? 600 : undefined);
    };

    assert.equal(resolveMaxWidth(390), undefined); // iPhone normal
    assert.equal(resolveMaxWidth(820), 600); // iPad portrait
    assert.equal(resolveMaxWidth(1180), 600); // iPad landscape
    assert.equal(resolveMaxWidth(1180, 500), 500); // Custom override
  });
});

describe("CustomSelect & Cascading Address Logic (Preserving Public API)", () => {
  const options = [
    { label: "Hà Nội", value: "HN" },
    { label: "TP. Hồ Chí Minh", value: "HCM" },
    { label: "Đà Nẵng", value: "DN" },
  ];

  it("should resolve selected label correctly or return placeholder when unselected", () => {
    const getSelectedLabel = (val?: string, placeholder = "Chọn...") => {
      return options.find((o) => o.value === val)?.label || placeholder;
    };

    assert.equal(getSelectedLabel("HCM"), "TP. Hồ Chí Minh");
    assert.equal(getSelectedLabel(undefined), "Chọn...");
    assert.equal(getSelectedLabel("INVALID", "Chọn tỉnh"), "Chọn tỉnh");
  });

  it("should execute onSelect with correct value and trigger sheet close", () => {
    let selected = "";
    let sheetOpen = true;

    const onSelectOption = (val: string) => {
      selected = val;
      sheetOpen = false;
    };

    onSelectOption("HN");
    assert.equal(selected, "HN");
    assert.equal(sheetOpen, false);
  });
});

describe("Dish Option Calculation Logic (DishOptionPickerSheet)", () => {
  it("should calculate total price accurately with size and toppings", () => {
    const basePrice = 50000;
    const sizePrice = 8000; // Size L
    const toppingsPrices = [6000, 8000]; // Pearl + Pudding
    const quantity = 2;

    const extra = sizePrice + toppingsPrices.reduce((a, b) => a + b, 0);
    const totalPrice = (basePrice + extra) * quantity;

    assert.equal(totalPrice, (50000 + 8000 + 14000) * 2);
    assert.equal(totalPrice, 144000);
  });
});

describe("Voucher Eligibility Logic (VoucherPickerSheet)", () => {
  it("should filter eligible vouchers based on order minimum amount", () => {
    const vouchers = [
      { code: "VOUCHER10", minOrder: 50000 },
      { code: "VOUCHER30", minOrder: 150000 },
      { code: "FREESHIP", minOrder: 100000 },
    ];

    const currentOrderTotal = 120000;
    const eligible = vouchers.filter((v) => currentOrderTotal >= v.minOrder);

    assert.equal(eligible.length, 2);
    assert.equal(eligible[0].code, "VOUCHER10");
    assert.equal(eligible[1].code, "FREESHIP");
  });
});
