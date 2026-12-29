import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Admin, AdminArea } from "@repo/types";
import { areasOf, isAdminAccount, pagesText } from "../../auth/access";
import { firstPage, pagesOf } from "../../navigation/pages";
import { isSameAccess, pickAdmins, toggleArea } from "../admins";

const account = (name: string, adminAreas?: AdminArea[]) => ({ role: { id: 1, name }, adminAreas });

describe("what an admin may open", () => {
  it("lets only admins in", () => {
    for (const name of ["ADMIN", "ROLE_ADMIN", "SUPER_ADMIN", "ROLE_SUPER_ADMIN"])
      assert.ok(isAdminAccount(account(name)), name);
    for (const name of ["CUSTOMER", "ROLE_DRIVER", "RESTAURANT", "NOT_ADMINS", ""])
      assert.ok(!isAdminAccount(account(name)), name);
    assert.deepEqual(areasOf(account("ROLE_DRIVER", ["ADMINS"])), []);
    assert.deepEqual(areasOf(null), []);
  });

  it("shows the pages of the areas, and the profile to everybody", () => {
    assert.deepEqual(pagesOf(["DRIVERS", "STORES"]), ["restaurants", "drivers", "profile"]);
    assert.deepEqual(pagesOf([]), ["profile"]);
    assert.equal(firstPage(["OVERVIEW", "FINANCE"]), "dashboard");
    assert.equal(firstPage(["FINANCE"]), "finance");
    assert.equal(firstPage([]), "profile");
  });

  it("keeps everything but the admins open with a server that knows no areas yet", () => {
    const areas = areasOf(account("ADMIN"));
    assert.equal(pagesOf(areas).length, 8);
    assert.ok(!areas.includes("ADMINS"));
  });

  it("names the pages in the order of the menu", () => {
    assert.equal(pagesText(["FINANCE", "OVERVIEW"]), "Overview, Finance");
    assert.equal(pagesText(["OVERVIEW", "ADMINS"]), "All pages");
  });
});

describe("the list of admins", () => {
  const admins: Admin[] = [
    { id: 1, name: "Trần Đức", email: "main@example.test", isMain: true, areas: [], isActive: true },
    { id: 2, name: "Lê Khoa", email: "some@example.test", isMain: false, areas: ["FINANCE"], isActive: true },
    {
      id: 3,
      name: "Đỗ Yến",
      email: "gone@example.test",
      phoneNumber: "0909",
      isMain: false,
      areas: [],
      isActive: false,
    },
  ];
  const found = (search: string, filter = "") => pickAdmins(admins, { search, filter }).map(({ id }) => id);

  it("is searched without accents, and filtered", () => {
    assert.deepEqual(found(""), [1, 2, 3]);
    assert.deepEqual(found(" duc "), [1]);
    assert.deepEqual(found("0909"), [3]);
    assert.deepEqual(found("", "some"), [2, 3]);
    assert.deepEqual(found("", "some,active"), [2]);
    assert.deepEqual(found("", "locked"), [3]);
  });

  it("knows whether something was changed", () => {
    assert.deepEqual(toggleArea(["FINANCE"], "STORES"), ["STORES", "FINANCE"]);
    assert.deepEqual(toggleArea(["STORES", "FINANCE"], "STORES"), ["FINANCE"]);
    assert.ok(isSameAccess({ isMain: true, areas: [] }, { isMain: true, areas: ["STORES"] }));
    assert.ok(!isSameAccess({ isMain: false, areas: [] }, { isMain: true, areas: [] }));
  });
});
