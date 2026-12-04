import { describe, expect, it } from "vitest";
import { mapItem } from "./fixtures";
import { searchProperties } from "./search";

const boaVista = mapItem({ id: "bv", name: "Sítio Boa Vista", municipality: "Maringá" });
const saoJoao = mapItem({ id: "sj", name: "Fazenda São João", municipality: null });
const items = [saoJoao, boaVista];

describe("searchProperties", () => {
  it("CA08: matches the name ignoring case and accents", () => {
    expect(searchProperties(items, "sao joao")).toEqual([saoJoao]);
  });

  it("CA08: matches the municipality ignoring case and accents", () => {
    expect(searchProperties(items, "MARINGA")).toEqual([boaVista]);
  });

  it("CA08: no match gives an empty list", () => {
    expect(searchProperties(items, "xyz")).toEqual([]);
  });

  it("CA08: a blank query keeps everything", () => {
    expect(searchProperties(items, "  ")).toEqual(items);
  });

  it("CA08: the not-informed fallback is not searchable", () => {
    expect(searchProperties(items, "informado")).toEqual([]);
  });
});
