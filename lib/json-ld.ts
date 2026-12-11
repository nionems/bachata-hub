/**
 * Serialises a JSON-LD object for use inside a <script> tag.
 * Replaces < > & with their Unicode escape sequences so a Firestore value
 * containing </script> can never break out of the script block.
 */
export function safeJsonLd(obj: object): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
}
