import assert from "node:assert/strict";
import test from "node:test";
import { driverKycFields } from "@repo/api";
import type { DriverProfile } from "@repo/types";
import { DOCUMENT_FIELDS, changesOf, draftOf } from "../documents";

const profile = {
  id: 7,
  vehicle_year: 2021,
  vehicle_brand: "Honda",
  tax_code: "8765432109",
  driver_license_expiry: "2030-01-31T00:00:00Z",
  kycRevisionState: { activeRevisionNumber: 1, legacyApproved: false, pendingRevision: null },
} as unknown as DriverProfile;

test("every document that is reviewed has a field", () => {
  assert.deepEqual(DOCUMENT_FIELDS.map(({ id }) => id).sort(), [...driverKycFields].sort());
});

test("only what was changed is sent", () => {
  const draft = draftOf(profile);
  assert.deepEqual(changesOf(profile, draft), {});
  assert.deepEqual(changesOf(profile, { ...draft, vehicle_year: "2023", vehicle_brand: " Honda ", tax_code: "" }), {
    vehicle_year: 2023,
    tax_code: null,
  });
});

test("a draft that waits for a review is what the changes are made to", () => {
  const waiting = {
    ...profile,
    kycRevisionState: {
      activeRevisionNumber: 1,
      legacyApproved: false,
      pendingRevision: { documents: { vehicle_brand: "Yamaha", vehicle_year: 2021 } },
    },
  } as unknown as DriverProfile;
  assert.equal(draftOf(waiting).vehicle_brand, "Yamaha");
  assert.deepEqual(changesOf(waiting, { ...draftOf(waiting), vehicle_brand: "Honda" }), { vehicle_brand: "Honda" });
});
