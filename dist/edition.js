// The entry page chooses one edition for the lifetime of the document.
const edition = globalThis.document?.documentElement?.dataset.edition ?? globalThis.process?.env?.PRALINE_EDITION;
export const copper = edition === 'copper';
export const visitsFrom = copper ? 10 : 7;
export const pantryFrom = copper ? 6 : 4;
export const atelierFrom = copper ? 12 : 5;
