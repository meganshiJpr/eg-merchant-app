import { apish } from "@/lib/net/apish";


export async function getMerchantUpiList() {
  try {
    const data = await apish("getMerchantUpiList", {});
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("[API] getMerchantUpiList response:", parsed);
    return parsed;
  } catch (error) {
    console.error("[API] getMerchantUpiList error:", error);
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      status: 0,
      success: false,
      message: error?.message || "Failed to fetch merchant UPI list",
    };
  }
}

export async function addMerchantUpi({ upi_id, is_primary = 0 }) {
  try {
    const payload = {
      upi_id: String(upi_id).trim(),
      is_primary: is_primary === 1 || is_primary === true || is_primary === "1" ? 1 : 0,
    };
    const data = await apish("addMerchantUpi", payload);
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("[API] addMerchantUpi response:", parsed);
    return parsed;
  } catch (error) {
    console.error("[API] addMerchantUpi error:", error);
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      status: 0,
      success: false,
      message: error?.message || "Failed to add UPI ID",
    };
  }
}

export async function updateMerchantUpi({ upi_id, id, old_upi_id, is_primary }) {
  try {
    const payload = {
      upi_id: String(upi_id).trim(),
    };
    if (id) payload.id = id;
    if (old_upi_id) payload.old_upi_id = old_upi_id;
    if (is_primary !== undefined) {
      payload.is_primary = is_primary === 1 || is_primary === true || is_primary === "1" ? 1 : 0;
    }

    const data = await apish("updateMerchantUpi", payload);
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("[API] updateMerchantUpi response:", parsed);
    return parsed;
  } catch (error) {
    console.error("[API] updateMerchantUpi error:", error);
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      status: 0,
      success: false,
      message: error?.message || "Failed to update UPI ID",
    };
  }
}

export async function deleteMerchantUpi({ id }) {
  try {
    const data = await apish("deleteMerchantUpi", {
      id: String(id),
    });
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("[API] deleteMerchantUpi response:", parsed);
    return parsed;
  } catch (error) {
    console.error("[API] deleteMerchantUpi error:", error);
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      status: 0,
      success: false,
      message: error?.message || "Failed to delete UPI ID",
    };
  }
}

/**
 * Normalizes different API response formats into a consistent array:
 * [ { id, upiId, isPrimary, status, raw } ]
 * Primary UPI is guaranteed to be at index 0.
 */
export function normalizeUpiList(res) {
  if (!res) return [];

  let rawList = [];

  if (Array.isArray(res)) {
    rawList = res;
  } else if (Array.isArray(res.data)) {
    rawList = res.data;
  } else if (Array.isArray(res.data?.upi_list)) {
    rawList = res.data.upi_list;
  } else if (Array.isArray(res.data?.list)) {
    rawList = res.data.list;
  } else if (Array.isArray(res.data?.upis)) {
    rawList = res.data.upis;
  } else if (Array.isArray(res.upi_list)) {
    rawList = res.upi_list;
  } else if (Array.isArray(res.list)) {
    rawList = res.list;
  } else if (typeof res.data === "string" && res.data.includes("@")) {
    return [{ id: "upi-1", upiId: res.data.trim(), isPrimary: true, isDefault: true }];
  } else if (res.data?.upi_id) {
    return [formatUpiItem(res.data, 0)];
  }

  const formatted = rawList
    .map((item, index) => formatUpiItem(item, index))
    .filter((item) => Boolean(item.upiId));

  // Sort: primary UPIs appear first
  const sorted = [...formatted].sort((a, b) => {
    if (a.isPrimary && !b.isPrimary) return -1;
    if (!a.isPrimary && b.isPrimary) return 1;
    return 0;
  });

  // If no UPI was explicitly tagged as primary, default the first one as primary
  if (sorted.length > 0 && !sorted.some((item) => item.isPrimary)) {
    sorted[0].isPrimary = true;
    sorted[0].isDefault = true;
  }

  return sorted;
}

function formatUpiItem(item, index = 0) {
  if (typeof item === "string") {
    const val = item.trim();
    return {
      id: `upi-${index}-${val}`,
      upiId: val,
      isPrimary: index === 0,
      isDefault: index === 0,
      raw: item,
    };
  }

  const upiId = item.upi_id || item.upiId || item.upi || item.vpa || "";
  const id = item.id || item.upi_id || `upi-${index}`;
  const isPrimary =
    item.is_primary === 1 ||
    item.is_primary === "1" ||
    item.is_primary === true ||
    item.primary === 1 ||
    item.primary === "1" ||
    item.primary === true ||
    item.is_default === 1 ||
    item.is_default === "1" ||
    item.is_default === true ||
    item.default === 1 ||
    item.default === "1";

  return {
    id: String(id),
    upiId: String(upiId).trim(),
    isPrimary: Boolean(isPrimary),
    isDefault: Boolean(isPrimary),
    status: item.status || "Pending",
    raw: item,
  };
}

/**
 * Checks if the add/update API response indicates success.
 * Correctly handles responses where status is "Pending", "Active", or returns object with upi_id / id.
 */
export function isUpiSuccessResponse(res) {
  if (!res || typeof res !== "object") return false;

  // Explicit failure codes
  if (
    res.status === 0 ||
    res.status === "0" ||
    res.success === 0 ||
    res.success === false
  ) {
    return false;
  }

  // Response has upi_id or id directly or in res.data
  if (res.upi_id || res.id || res.data?.upi_id || res.data?.id) {
    return true;
  }

  // Common success indicators
  const st = String(res.status || "").toLowerCase();
  if (
    res.status === 1 ||
    res.status === "1" ||
    res.status === true ||
    res.success === 1 ||
    res.success === "1" ||
    res.success === true ||
    ["pending", "active", "approved", "success", "verified"].includes(st)
  ) {
    return true;
  }

  return false;
}

/**
 * Extracts a normalized UPI item from an add/update response
 */
export function extractUpiFromResponse(res) {
  if (!res || typeof res !== "object") return null;
  const target = res.data && typeof res.data === "object" ? res.data : res;
  if (target.upi_id) {
    const isPrimary =
      target.is_primary === 1 ||
      target.is_primary === "1" ||
      target.is_primary === true;
    return {
      id: String(target.id || `upi-${Date.now()}`),
      upiId: String(target.upi_id).trim(),
      status: target.status || "Pending",
      isPrimary: Boolean(isPrimary),
      isDefault: Boolean(isPrimary),
      raw: target,
    };
  }
  return null;
}

