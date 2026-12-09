import { apish } from "@/lib/net/apish";

async function postAepsApi(action, payload = {}) {
  try {
    console.log(`>>> [AEPS Wallet] Dispatching ${action} with payload:`, payload);
    const data = await apish("/apisf/apiaeps", action, payload);
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log(`>>> [AEPS Wallet] ${action} response:`, parsed);
    return parsed;
  } catch (error) {
    if (
      error?.data &&
      typeof error.data === "object" &&
      ("success" in error.data || "status" in error.data || "message" in error.data)
    ) {
      console.log(`>>> [AEPS Wallet] ${action} ApiError payload:`, error.data);
      return error.data;
    }
    console.error(`${action} Error:`, error);
    throw error;
  }
}

export function formatServiceType(serviceType = "") {
  const s = String(serviceType || "").trim();
  if (!s) return "";
  return s
    .split("_")
    .filter(Boolean)
    .map((word) => {
      const upper = word.toUpperCase();
      if (upper === "UPI" || upper === "AEPS" || upper === "IMPS" || upper === "NEFT") {
        return upper;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

export function fetchAepsWalletBalance() {
  return postAepsApi("getAepsWalletBalance", {});
}

export function fetchAepsLedger({
  from = "",
  to = "",
  page = 1,
  keyword = "",
  type = "",
} = {}) {
  return postAepsApi("getLedger", {
    from: String(from || ""),
    to: String(to || ""),
    page: Number(page) || 1,
    keyword: String(keyword || ""),
    type: String(type || ""),
  });
}

export function fetchAepsTransactions({
  from = "",
  to = "",
  page = 1,
  keyword = "",
  service_type = "",
  status = "",
  shop_id = "",
  provider_id = "",
} = {}) {
  return postAepsApi("getAepsTransactions", {
    from: String(from || ""),
    to: String(to || ""),
    page: Number(page) || 1,
    keyword: String(keyword || ""),
    service_type: String(service_type || ""),
    status: String(status || ""),
    shop_id: String(shop_id || ""),
    provider_id: String(provider_id || ""),
  });
}

export function fetchAepsPendingSettlements({ page = 1, payout_id, ledger_id, status } = {}) {
  const payload = {
    page: Number(page) || 1,
  };
  if (payout_id) payload.payout_id = String(payout_id);
  if (ledger_id) payload.ledger_id = String(ledger_id);
  if (status) payload.status = String(status);
  return postAepsApi("getAepsPendingSettlements", payload);
}

export function fetchSettledCommissionsBank({
  from = "",
  to = "",
  page = 1,
  keyword = "",
  service_type = "",
  status = "",
} = {}) {
  return postAepsApi("getSettledCommissionsBank", {
    from: String(from || ""),
    to: String(to || ""),
    page: Number(page) || 1,
    keyword: String(keyword || ""),
    service_type: String(service_type || ""),
    status: String(status || ""),
  });
}

export function fetchSettledCommissionsWallet({
  from = "",
  to = "",
  page = 1,
  keyword = "",
  service_type = "",
} = {}) {
  return postAepsApi("getSettledCommissionsWallet", {
    from: String(from || ""),
    to: String(to || ""),
    page: Number(page) || 1,
    keyword: String(keyword || ""),
    service_type: String(service_type || ""),
  });
}
