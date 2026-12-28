/** Postgres refuses a NUL character, and half of a character that takes two, such as an emoji. */
export const canStore = (text: string) => !text.includes("\0") && text.isWellFormed();
