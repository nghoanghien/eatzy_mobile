import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { atLeast, issuesOf, type FormField } from "../../../shared/form/fields";
import { ageOf, applicationOf, dayOf } from "../application";

const FIELDS: FormField[] = [
  { kind: "text", id: "name", label: "Name", check: atLeast(2, "Too short") },
  { kind: "date", id: "born", label: "Born" },
  { kind: "photo", id: "photo", label: "Photo", ratio: 1 },
  { kind: "photo", id: "card", label: "Card", ratio: 1, isOptional: true },
];

describe("a form described by its fields", () => {
  it("asks for everything that is not optional", () => {
    assert.deepEqual(issuesOf(FIELDS, {}), {
      name: "Fill in this field",
      born: "Choose a date",
      photo: "Choose a photo",
    });
  });

  it("checks what was filled in, and is content in the end", () => {
    const values = { name: " a ", born: "1998-02-03", photo: "file:///a.jpg" };
    assert.deepEqual(issuesOf(FIELDS, values), { name: "Too short" });
    assert.deepEqual(issuesOf(FIELDS, { ...values, name: "An" }), {});
  });
});

const FORM = {
  ...{ fullName: " Nguyễn Văn A ", phone: "0901234567", dob: "2000-01-01", gender: "female", address: "1 Lê Lợi" },
  ...{ city: "Hà Nội", idType: "CCCD", idNumber: "012345678901", idFront: "f", idBack: "b", selfie: "s" },
  ...{ licenseNumber: "790123", licenseClass: "A2", licensePhoto: "l", vehicleType: "MANUAL", brand: "Honda" },
  ...{ model: "Wave", plate: "59-X1 1", year: "2022", registration: "r", insurance: "i", vehiclePhoto: "v" },
  ...{ recordNumber: "123456", recordIssued: "2026-05-01", recordPhoto: "c", bankName: "ACB", accountHolder: "A" },
  ...{ accountNumber: "012345", taxCode: "80123456", isAgreed: "yes" },
};

describe("an application", () => {
  it("carries every photo under the name of the server, and nothing that an administrator decides", () => {
    const { user, ...documents } = applicationOf(7, FORM);
    assert.deepEqual(user, {
      id: 7,
      name: "Nguyễn Văn A",
      phoneNumber: "0901234567",
      address: "1 Lê Lợi, Hà Nội",
      gender: "FEMALE",
      age: ageOf("2000-01-01"),
    });
    assert.equal(documents.vehicle_year, 2022);
    assert.equal(documents.national_id_back, "b");
    assert.equal(documents.criminal_record_image, "c");
    // Optional and left empty
    assert.equal("driver_license_expiry" in documents || "bank_account_image" in documents, false);
    assert.equal(
      Object.keys(documents).some((key) => /status|limit|reason/i.test(key)),
      false,
    );
  });

  it("counts full years", () => {
    assert.equal(ageOf("2000-12-28", new Date(2026, 11, 27)), 25);
    assert.equal(ageOf("2000-12-27", new Date(2026, 11, 27)), 26);
    assert.equal(dayOf(new Date(2026, 4, 1)), "2026-05-01");
  });
});
