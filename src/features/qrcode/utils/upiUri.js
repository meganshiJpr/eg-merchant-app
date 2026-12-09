/**
 * UPI URI & Amount Handling Utilities
 *
 * Standard UPI URI specification:
 * upi://pay?pa=<UPI_ID>&pn=<MERCHANT_NAME>&cu=INR[&am=<AMOUNT>]
 */

/**
 * Validates a UPI ID against standard format (e.g. username@handle).
 *
 * @param {string} upiId
 * @returns {boolean}
 */
export function validateUpiId(upiId) {
  if (!upiId || typeof upiId !== "string") return false;
  const trimmed = upiId.trim();
  // Standard UPI ID pattern: Alphanumeric with dots/hyphens, single @, and handle
  const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
  return upiRegex.test(trimmed);
}

/**
 * Checks if a UPI ID is already present in the list (case-insensitive).
 *
 * @param {string} newUpiId
 * @param {Array<{ id: string, upiId: string }>} list
 * @param {string|null} excludeId - ID of item being edited, if any
 * @returns {boolean}
 */
export function isDuplicateUpiId(newUpiId, list = [], excludeId = null) {
  if (!newUpiId) return false;
  const cleanTarget = newUpiId.trim().toLowerCase();
  return list.some(
    (item) => item.id !== excludeId && item.upiId.trim().toLowerCase() === cleanTarget
  );
}

/**
 * Sanitizes user input for payment amount (positive numbers, max 2 decimals).
 *
 * @param {string} input
 * @returns {string} Sanitized string
 */
export function sanitizeAmountInput(input) {
  if (!input) return "";
  // Strip non-numeric/non-decimal characters
  let clean = input.replace(/[^0-9.]/g, "");

  // Allow only single decimal point
  const parts = clean.split(".");
  if (parts.length > 2) {
    clean = `${parts[0]}.${parts.slice(1).join("")}`;
  }

  // Limit decimal places to 2
  if (parts.length === 2 && parts[1].length > 2) {
    clean = `${parts[0]}.${parts[1].slice(0, 2)}`;
  }

  return clean;
}

/**
 * Builds the standard UPI payment URI payload for QR generation.
 *
 * @param {Object} params
 * @param {string} params.upiId - Merchant UPI ID (e.g. 9694951603@ptyes)
 * @param {string} [params.merchantName="Merchant"] - Merchant / Business name
 * @param {string|number} [params.amount=""] - Optional payment amount
 * @returns {string} UPI payment URI
 */
export function buildUpiUri({ upiId, merchantName = "Merchant", amount = "" }) {
  if (!upiId) return "";

  const cleanUpi = upiId.trim();
  const cleanName = encodeURIComponent((merchantName || "Merchant").trim());
  let uri = `upi://pay?pa=${cleanUpi}&pn=${cleanName}&cu=INR`;

  // Only append &am= if a valid positive number is provided
  const num = parseFloat(amount);
  if (!isNaN(num) && num > 0) {
    uri += `&am=${num.toFixed(2)}`;
  }

  return uri;
}
