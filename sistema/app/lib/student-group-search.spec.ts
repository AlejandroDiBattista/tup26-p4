import { describe, expect, it } from "vitest";

import { parseStudentGroupSearch } from "./student-group-search";

describe("parseStudentGroupSearch", () => {
  it.each([
    ["g1", 1],
    [" G10 ", 10],
    [" SG ", null],
    ["g10 Pérez", undefined],
    ["63140", undefined],
    ["", undefined],
  ])("interprets %j as %s", (query, group) => {
    expect(parseStudentGroupSearch(query)).toBe(group);
  });
});
