// Static Configurations & Pure Utility Functions for AEPS Merchant Onboarding

// Fields that MUST always remain editable/enabled for the user
export const EDITABLE_FIELDS = new Set([
  "userPan",
  "aadhaarNumber",
  "companyType",
  "merchantState",
  "merchantDistrictName",
  "merchantCityName",
  "merchantPinCode",
  "shopState",
  "shopDistrict",
  "shopCity",
  "shopPincode",
]);

// Fields that should NEVER render as visible inputs (handled in background / payload)
export const HIDDEN_FIELDS = new Set([
  "shopLatitude",
  "shopLongitude",
]);

export const FIELD_CONFIG = {
  // Merchant details
  middleName: { type: "text", label: "Middle Name", placeholder: "Enter middle name", colSpan: 1 },
  lastName: { type: "text", label: "Last Name", placeholder: "Enter last name", colSpan: 1 },
  merchantPhoneNumber: {
    type: "tel",
    label: "Merchant Phone Number",
    placeholder: "10-digit mobile number",
    inputMode: "numeric",
    maxLength: 10,
    regex: /^[6-9]\d{9}$/,
    errorMessage: "Enter a valid 10-digit mobile number",
    colSpan: 1,
  },
  companyLegalName: { type: "text", label: "Company Legal Name", placeholder: "Enter registered legal name", colSpan: 2 },
  companyType: { type: "select", label: "Company Type / Category", placeholder: "Select company type", colSpan: 2 },
  emailId: {
    type: "email",
    label: "Email Address",
    placeholder: "e.g. name@example.com",
    regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    errorMessage: "Enter a valid email address",
    colSpan: 1,
  },

  // Merchant Address
  merchantAddress1: { type: "text", label: "Address Line 1", placeholder: "House, building or street", colSpan: 2 },
  merchantAddress2: { type: "text", label: "Address Line 2", placeholder: "Area or locality", colSpan: 2 },
  merchantState: { type: "select", label: "State", placeholder: "Select state", colSpan: 1 },
  merchantDistrictName: { type: "text", label: "District", placeholder: "Enter district", colSpan: 1 },
  merchantCityName: { type: "text", label: "City", placeholder: "Enter city", colSpan: 1 },
  merchantPinCode: {
    type: "text",
    label: "PIN Code",
    placeholder: "6-digit PIN code",
    inputMode: "numeric",
    maxLength: 6,
    regex: /^\d{6}$/,
    errorMessage: "Enter a valid 6-digit PIN code",
    colSpan: 1,
  },

  // KYC
  userPan: {
    type: "text",
    label: "Personal PAN",
    placeholder: "e.g. ABCDE1234F",
    maxLength: 10,
    autoCapitalize: "characters",
    regex: /^[A-Za-z]{5}\d{4}[A-Za-z]$/,
    errorMessage: "Enter a valid 10-character PAN number",
    colSpan: 1,
  },
  aadhaarNumber: {
    type: "password",
    label: "Aadhaar Card Number",
    placeholder: "Enter 12-digit Aadhaar",
    inputMode: "numeric",
    maxLength: 12,
    regex: /^\d{12}$/,
    errorMessage: "Enter a valid 12-digit Aadhaar number",
    colSpan: 1,
    isAadhaar: true,
  },

  // Bank
  companyBankAccountNumber: {
    type: "text",
    label: "Bank Account Number",
    placeholder: "Enter account number",
    inputMode: "numeric",
    colSpan: 1,
  },
  bankIfscCode: {
    type: "text",
    label: "IFSC Code",
    placeholder: "e.g. PUNB0123600",
    maxLength: 11,
    autoCapitalize: "characters",
    regex: /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/,
    errorMessage: "Enter a valid 11-character IFSC code",
    colSpan: 1,
  },
  companyBankName: { type: "text", label: "Bank Name", placeholder: "Enter bank name", colSpan: 1 },
  bankAccountName: { type: "text", label: "Account Holder Name", placeholder: "Name as per bank records", colSpan: 1 },

  // Shop Address
  shopAddress: { type: "text", label: "Shop Address", placeholder: "Enter shop address", colSpan: 2 },
  shopState: { type: "select", label: "Shop State", placeholder: "Select shop state", colSpan: 1 },
  shopDistrict: { type: "text", label: "Shop District", placeholder: "Enter shop district", colSpan: 1 },
  shopCity: { type: "text", label: "Shop City", placeholder: "Enter shop city", colSpan: 1 },
  shopPincode: {
    type: "text",
    label: "Shop PIN Code",
    placeholder: "6-digit PIN code",
    inputMode: "numeric",
    maxLength: 6,
    regex: /^\d{6}$/,
    errorMessage: "Enter a valid 6-digit PIN code",
    colSpan: 1,
  },
};

export const DEFAULT_SECTIONS = [
  {
    section: "merchant_details",
    fields: [
      { name: "firstName", required: true },
      { name: "lastName", required: true },
      { name: "merchantPhoneNumber", required: true },
      { name: "companyLegalName", required: false },
      { name: "companyType", required: true, type: "select" },
      { name: "emailId", required: true },
    ],
  },
  {
    section: "merchant_address",
    fields: [
      { name: "merchantAddress1", required: true },
      { name: "merchantState", required: true, type: "select" },
      { name: "merchantCityName", required: true },
      { name: "merchantDistrictName", required: true },
      { name: "merchantPinCode", required: true },
    ],
  },
  {
    section: "kyc",
    fields: [
      { name: "userPan", required: true },
      { name: "aadhaarNumber", required: true },
    ],
  },
  {
    section: "settlement",
    fields: [
      { name: "companyBankAccountNumber", required: true },
      { name: "bankIfscCode", required: true },
      { name: "companyBankName", required: true },
      { name: "bankAccountName", required: true },
    ],
  },
  {
    section: "shop_details",
    fields: [
      { name: "shopAddress", required: true },
      { name: "shopCity", required: true },
      { name: "shopDistrict", required: true },
      { name: "shopState", required: true, type: "select" },
      { name: "shopPincode", required: true },
    ],
  },
];

export function isFieldDisabled(fieldName, prefilledSet) {
  if (EDITABLE_FIELDS.has(fieldName)) return false;
  return Boolean(prefilledSet && prefilledSet.has(fieldName));
}

export function formatCamelCase(name = "") {
  return name
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
}

export function normalizeOptions(rawOptions) {
  if (!rawOptions) return [];

  const list = Array.isArray(rawOptions)
    ? rawOptions
    : Array.isArray(rawOptions?.data)
    ? rawOptions.data
    : Array.isArray(rawOptions?.options)
    ? rawOptions.options
    : [];

  return list
    .filter((item) => {
      if (typeof item === "object" && item !== null) {
        if (item.stateId === 99 || item.state === "Select State") return false;
      }
      return true;
    })
    .map((item) => {
      if (typeof item !== "object" || item === null) {
        return { value: String(item), label: String(item) };
      }

      const val = item.value ?? item.mccCode ?? item.stateId ?? item.id ?? item.code ?? "";
      let lbl = item.label ?? item.state ?? item.name ?? item.title ?? "";

      if (item.mccDescription) {
        lbl = item.mccCode ? `${item.mccDescription} (${item.mccCode})` : item.mccDescription;
      }

      return {
        value: String(val),
        label: String(lbl || val),
      };
    });
}

export function resolveFieldOptions(field, optionsPool = {}) {
  if (field?.options) return normalizeOptions(field.options);

  const source = field?.options_source;
  if (source && optionsPool) {
    if (optionsPool[source]) return normalizeOptions(optionsPool[source]);
    if (source === "company_types" && optionsPool.company_type) return normalizeOptions(optionsPool.company_type);
    if ((source === "states_list" || source === "fingpay_states" || source === "state") && optionsPool.state) {
      return normalizeOptions(optionsPool.state);
    }
  }

  if (field?.name === "merchantState" || field?.name === "shopState") {
    if (optionsPool?.state) return normalizeOptions(optionsPool.state);
    if (optionsPool?.states) return normalizeOptions(optionsPool.states);
  }
  if (field?.name === "companyType") {
    if (optionsPool?.company_type) return normalizeOptions(optionsPool.company_type);
    if (optionsPool?.company_types) return normalizeOptions(optionsPool.company_types);
  }

  return [];
}

// Helper to build the exact backend payload (eliminates duplicate code)
export function buildMerchantPayload({
  form,
  serviceProvider,
  selectedServiceProvider,
  selectedShopId,
  companyType,
  emailId,
  gpsCoords,
  otp = "",
  pidXml = "",
}) {
  const selectedProviderObj = serviceProvider.find(
    (p) => String(p.id) === String(selectedServiceProvider)
  );
  const providerServiceName =
    selectedProviderObj?.api_name?.toLowerCase() || form.service || "fingpay";

  const lat = gpsCoords.latitude || "";
  const lng = gpsCoords.longitude || "";

  return {
    service: providerServiceName,
    provider_id: selectedServiceProvider,
    shop_id: selectedShopId,
    ...(otp ? { otp } : {}),
    ...(pidXml ? { pid_data: pidXml } : {}),
    merchant: JSON.stringify({
      firstName: (form.firstName || "").trim(),
      lastName: (form.lastName || "").trim(),
      middleName: (form.middleName || "").trim(),
      merchantPhoneNumber: form.merchantPhoneNumber || "",
      merchantAddress: JSON.stringify({
        merchantAddress1: (form.merchantAddress1 || "").trim(),
        merchantAddress2: (form.merchantAddress2 || "").trim(),
        merchantState: Number(form.merchantState) || form.merchantState || 0,
        merchantCityName: form.merchantCityName || "",
        merchantDistrictName: form.merchantDistrictName || "",
        merchantPinCode: form.merchantPinCode || "",
      }),

      latitude: lat,
      longitude: lng,
      companyType: Number(form.companyType) || form.companyType || companyType,
      companyLegalName: form.companyLegalName || "",
      emailId: form.emailId || emailId,

      kyc: JSON.stringify({
        userPan: (form.userPan || "").trim().toUpperCase(),
        aadhaarNumber: form.aadhaarNumber || "",
      }),

      settlementV1: JSON.stringify({
        companyBankAccountNumber: form.companyBankAccountNumber || "",
        bankIfscCode: (form.bankIfscCode || "").trim().toUpperCase(),
        companyBankName: (form.companyBankName || "").trim(),
        bankAccountName: (form.bankAccountName || "").trim(),
      }),

      merchantKycAddressData: JSON.stringify({
        shopAddress: (form.shopAddress || "").trim(),
        shopCity: form.shopCity || "",
        shopDistrict: form.shopDistrict || "",
        shopState: Number(form.shopState) || form.shopState || 0,
        shopPincode: form.shopPincode || "",
        shopLatitude: lat,
        shopLongitude: lng,
      }),
    }),
  };
}

export function extractTxnData(res) {
  if (!res) return { primary_key_id: "", encoded_fp_txn_id: "" };

  const candidates = [
    res?.response?.data?.data,
  ];

  for (const c of candidates) {
    if (c && typeof c === "object") {
      const pId = c.primary_key_id ?? c.primaryKeyId ?? c.primaryKey ?? "";
      const txnId = c.encoded_fp_txn_id ?? c.encodeFPTxnId ?? c.encodeFpTxnId ?? c.fpTxnId ?? "";
      if (pId || txnId) {
        return {
          primary_key_id: String(pId || ""),
          encoded_fp_txn_id: String(txnId || ""),
        };
      }
    }
  }

  return { primary_key_id: "", encoded_fp_txn_id: "" };
}

// Helper to reliably extract merchant phone number from any API response structure
export function extractPhoneNumberFromResponse(res) {
  if (!res) return "";

  let d = res.data;
  if (typeof d === "string") {
    try {
      d = JSON.parse(d);
    } catch {
      // ignore
    }
  }

  let nestedData = res?.response?.data;
  if (typeof nestedData === "string") {
    try {
      nestedData = JSON.parse(nestedData);
    } catch {
      // ignore
    }
  }

  const raw = res?.response?.data || res?.data || res || {};
  let parsedRaw = raw;
  if (typeof raw === "string") {
    try {
      parsedRaw = JSON.parse(raw);
    } catch {
      // ignore
    }
  }

  const m =
    (d && typeof d === "object" ? d.merchant : null) ||
    (parsedRaw && typeof parsedRaw === "object" ? parsedRaw.merchant : null) ||
    res?.merchant ||
    {};

  const candidates = [
    res?.merchantPhoneNumber,
    d?.merchantPhoneNumber,
    parsedRaw?.merchantPhoneNumber,
    nestedData?.merchantPhoneNumber,
    res?.merchant_phone_number,
    d?.merchant_phone_number,
    parsedRaw?.merchant_phone_number,
    res?.mobile,
    d?.mobile,
    parsedRaw?.mobile,
    nestedData?.mobile,
    m?.merchantPhoneNumber,
    m?.mobile,
    m?.phoneNumber,
    res?.phoneNumber,
    d?.phoneNumber,
    parsedRaw?.phoneNumber,
  ];

  for (const c of candidates) {
    if (c !== undefined && c !== null && String(c).trim() !== "") {
      return String(c).trim();
    }
  }

  return "";
}

export const defaultInitialForm = {
  service: "fingpay",
  merchantLoginId: "",
  merchantLoginPin: "",
  firstName: "",
  middleName: "",
  lastName: "",
  merchantPhoneNumber: "",
  companyLegalName: "",
  companyType: "",
  emailId: "",
  merchantAddress1: "",
  merchantState: "",
  merchantCityName: "",
  merchantDistrictName: "",
  merchantPinCode: "",
  userPan: "",
  aadhaarNumber: "",
  companyBankAccountNumber: "",
  bankIfscCode: "",
  companyBankName: "",
  bankAccountName: "",
  shopAddress: "",
  shopCity: "",
  shopDistrict: "",
  shopState: "",
  shopPincode: "",
};
