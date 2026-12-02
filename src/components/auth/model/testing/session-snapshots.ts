import type { SessionSnapshot } from "../session-snapshot";

const SETTLED = { error: null, isPending: false, isRefetching: false };

export const absent: SessionSnapshot = { ...SETTLED, data: null };
export const loading: SessionSnapshot = { ...absent, isPending: true, isRefetching: true };
export const refetching: SessionSnapshot = { ...absent, isRefetching: true };
export const broken: SessionSnapshot = { ...absent, error: new Error("unreachable") };

export const anonymous: SessionSnapshot = {
  ...SETTLED,
  data: { user: { name: "Anonymous", isAnonymous: true } },
};

export const registered: SessionSnapshot = {
  ...SETTLED,
  data: { user: { name: "Ana", isAnonymous: false } },
};
