/** Home Assistant rejects with plain objects as well as with errors */
export const getErrorMessage = (e: unknown) =>
  e && typeof e === "object" && "message" in e
    ? String(e.message)
    : "Unknown error";
