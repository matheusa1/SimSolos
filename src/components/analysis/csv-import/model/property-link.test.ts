import { describe, expect, it } from "vitest";
import {
  INITIAL_LINK_STATE,
  applyLoadResult,
  chooseProperty,
  isSelected,
  removeLink,
  sectionMode,
  stopLinking,
  startLinking,
  type LinkState,
} from "./property-link";

const sitio = { id: "p1", name: "Sítio Boa Vista" };
const summary = (id: string, name: string) => ({
  id,
  name,
  municipality: null,
  notes: null,
  areaHa: 1,
  createdAt: new Date(0),
});

describe("property link state", () => {
  it("starts with no link and nothing loaded", () => {
    expect(INITIAL_LINK_STATE).toEqual({ linked: null, choosing: false, load: "idle", options: [], event: "none" });
  });

  it("CA12: a visitor is invited to sign in and nothing is loaded", () => {
    const state = startLinking(INITIAL_LINK_STATE, false);
    expect(state).toMatchObject({ choosing: true, load: "signIn", options: [] });
  });

  it("CA13: a signed-in user starts loading", () => {
    expect(startLinking(INITIAL_LINK_STATE, true)).toMatchObject({ choosing: true, load: "loading" });
  });

  it("CA13: a loaded list becomes the options", () => {
    const loading = startLinking(INITIAL_LINK_STATE, true);
    const state = applyLoadResult(loading, { ok: true, data: [summary("p1", "Sítio Boa Vista"), summary("p2", "Fazenda")] });
    expect(state.load).toBe("ok");
    expect(state.options).toEqual([sitio, { id: "p2", name: "Fazenda" }]);
  });

  it("CA14: an empty list is the empty state", () => {
    const state = applyLoadResult(startLinking(INITIAL_LINK_STATE, true), { ok: true, data: [] });
    expect(state).toMatchObject({ load: "empty", options: [] });
  });

  it("CA12: an unauthenticated answer invites to sign in", () => {
    const state = applyLoadResult(startLinking(INITIAL_LINK_STATE, true), { ok: false, reason: "unauthenticated" });
    expect(state.load).toBe("signIn");
  });

  it("CA17: a failure keeps the link already chosen", () => {
    const linked: LinkState = { ...INITIAL_LINK_STATE, linked: sitio };
    const state = applyLoadResult(startLinking(linked, true), { ok: false, reason: "unavailable" });
    expect(state).toMatchObject({ load: "failed", linked: sitio });
  });

  it("CA13: choosing links the property and closes the list", () => {
    const state = chooseProperty(startLinking(INITIAL_LINK_STATE, true), sitio);
    expect(state).toMatchObject({ linked: sitio, choosing: false, load: "idle", options: [], event: "chosen" });
  });

  it("CA13: changing keeps the link until another is chosen", () => {
    const linked = chooseProperty(INITIAL_LINK_STATE, sitio);
    const changing = startLinking(linked, true);
    expect(changing.linked).toEqual(sitio);
    expect(chooseProperty(changing, { id: "p2", name: "Fazenda" }).linked?.id).toBe("p2");
  });

  it("CA13: removing clears the link and closes the list", () => {
    const state = removeLink();
    expect(state).toMatchObject({ linked: null, choosing: false, load: "idle", options: [], event: "removed" });
  });

  it("CA13: giving up on choosing keeps the current link", () => {
    const state = stopLinking(startLinking(chooseProperty(INITIAL_LINK_STATE, sitio), true));
    expect(state).toMatchObject({ linked: sitio, choosing: false, load: "idle", options: [] });
  });

  it("section mode: unlinked, linked or choosing", () => {
    expect(sectionMode(INITIAL_LINK_STATE)).toBe("unlinked");
    expect(sectionMode(chooseProperty(INITIAL_LINK_STATE, sitio))).toBe("linked");
    expect(sectionMode(startLinking(chooseProperty(INITIAL_LINK_STATE, sitio), true))).toBe("choosing");
  });

  it("isSelected compares by id", () => {
    expect(isSelected(sitio, { id: "p1", name: "other" })).toBe(true);
    expect(isSelected(sitio, { id: "p2", name: "Sítio Boa Vista" })).toBe(false);
    expect(isSelected(null, sitio)).toBe(false);
  });
});
