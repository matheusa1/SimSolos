/** Raw form values, kept exactly as typed; the server parses comma decimals. */
export type FormValues = Record<string, string>;

export type ProductEntry = { checked: boolean; params: FormValues };

/** Every catalog product of the kind, keyed by id; unchecked products keep their edits. */
export type ProductsState = Record<string, ProductEntry>;

export type ProductOption = { id: string; label: string };

export type ProductParamField = { name: string; label: string; unit: string };
