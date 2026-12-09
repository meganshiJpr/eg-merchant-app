"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  getMerchantShopsList,
  getMerchantOnboardingStatus,
  getMerchantFormData,
  submitMerchantAEPSOnboard,
  sendMerchantOnboardingOtp,
  merchantBiometricEkyc,
  merchantTwoFactorAuth,
} from "@/features/aeps/api";
import { handleAepsOnboardingAction } from "../utils/aepsActionHandler";
import { useAuthStore } from "@/lib/auth/store";
import Cookies from "js-cookie";
import AepsOtpVerification from "./AepsOtpVerification";
import AepsBiometricVerification from "./AepsBiometricVerification";
import AepsSuccessView from "./AepsSuccessView";
import AepsServiceSelection, { AEPS_SERVICES } from "./AepsServiceSelection";
import AepsOnboardingStatusModal from "./AepsOnboardingStatusModal";
import AepsShopSelector from "./AepsShopSelector";
import AepsTransactionResult from "./AepsTransactionResult";
import AepsUpiQrStatusView from "./AepsUpiQrStatusView";
import AepsMerchantRegistrationForm from "./AepsMerchantRegistrationForm";
import { convertPidXmlToCaptureResponse } from "@/lib/aeps/mantraRD";
import { extractDeviceSerialNo } from "@/lib/aeps/mantraRD";
import {
  DEFAULT_SECTIONS,
  buildMerchantPayload,
  extractTxnData,
  extractPhoneNumberFromResponse,
  defaultInitialForm,
} from "../config/onboardingConfig";
import { useAepsCustomerTransaction } from "../hooks/useAepsCustomerTransaction";
import { useUpiCashWithdrawal } from "../hooks/useUpiCashWithdrawal";

export default function AepsSingleOnBoardingForm({
  onSubmit,
  companyType = 5732,
  emailId = "",
  onHeaderUpdate,
  initialService = "",
}) {
  const router = useRouter();
  const [viewStage, setViewStage] = useState("selection");
  const [selectedService, setSelectedService] = useState(initialService);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [onboardCheck, setOnboardCheck] = useState({
    loading: false,
    checked: false,
    isAlreadyOnboard: false,
    status: "",
    twoFaStatus: false,
    merchantLoginId: "",
    error: "",
  });
  const [onboardingStatus, setOnboardingStatus] = useState({
    profileComplete: false,
    otpVerified: false,
    biometricDone: false,
  });

  const [form, setForm] = useState(defaultInitialForm);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Shop & Provider Selection State
  const [shops, setShops] = useState([]);
  const [serviceProvider, setServiceProvider] = useState([]);
  const [selectedShopId, setSelectedShopId] = useState("");
  const [selectedServiceProvider, setSelectedServiceProvider] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [shopsLoading, setShopsLoading] = useState(false);
  const [shopsError, setShopsError] = useState("");
  const [formDataLoading, setFormDataLoading] = useState(false);

  // Dynamic API sections & options
  const [dynamicSections, setDynamicSections] = useState(DEFAULT_SECTIONS);
  const [optionsPool, setOptionsPool] = useState({});
  const [gpsCoords, setGpsCoords] = useState({ latitude: "", longitude: "" });

  // Set of field names that arrived pre-filled from backend
  const [prefilledFields, setPrefilledFields] = useState(new Set());

  // Dynamic Bank Lists for AEPS transactions
  const [bankList, setBankList] = useState([]);
  const [aadhaarPayBankList, setAadhaarPayBankList] = useState([]);

  // Verification stage tokens
  const [verifiedOtp, setVerifiedOtp] = useState("");
  const [submittedRefId, setSubmittedRefId] = useState("");
  const [merchantLoginId, setMerchantLoginId] = useState("");
  const [otpTxnData, setOtpTxnData] = useState({
    primary_key_id: "",
    encoded_fp_txn_id: "",
  });
  const [twoFaRefNo, setTwoFaRefNo] = useState("");

  // Customer AEPS Transactions Hook (Module 4)
  const {
    transactionResult,
    setTransactionResult,
    handleCustomerServiceTransaction,
    handleGenerateTransactionOtp,
  } = useAepsCustomerTransaction({
    selectedShopId,
    selectedServiceProvider,
    merchantLoginId,
    gpsCoords,
    form,
    onboardCheck,
    setOnboardCheck,
    selectedService,
    setViewStage,
    setError,
    setSubmitting,
    onSubmitProp: onSubmit,
  });

  // UPI Cash Withdrawal Hook (QR + 10s orderDetails polling)
  const {
    upiTxn,
    secondsLeft,
    isQrExpired,
    initiateUpiCashWithdrawal,
    checkStatusNow,
    resetUpiWithdrawal,
  } = useUpiCashWithdrawal({
    selectedShopId,
    selectedServiceProvider,
    merchantLoginId,
    gpsCoords,
    form,
    onboardCheck,
    setViewStage,
    setError,
    setSubmitting,
  });

  function saveSelectedShopProvider(key, value) {
    try {
      if (typeof window !== "undefined") {
        const raw = sessionStorage.getItem("aeps_saved_shop_provider");
        const current = raw ? JSON.parse(raw) : {};
        current[key] = String(value || "");
        sessionStorage.setItem("aeps_saved_shop_provider", JSON.stringify(current));
      }
    } catch (e) { }
  }

  useEffect(() => {
    async function fetchShops() {
      setShopsLoading(true);
      setShopsError("");

      try {
        const response = await getMerchantShopsList();
        if (response?.success === false) {
          throw new Error(response.message || "Failed to fetch shops.");
        }

        const shopList = response?.response?.data?.shops ?? [];
        const providers = response?.response?.data?.aeps_service_provider ?? [];

        if (!Array.isArray(shopList)) {
          throw new Error("Invalid shop list received from API.");
        }

        setShops(shopList);
        setServiceProvider(providers);

        // Retrieve any saved shop & provider from session
        let savedShopId = "";
        let savedProviderId = "";
        

        try {
          if (typeof window !== "undefined") {
            const rawSaved = sessionStorage.getItem("aeps_saved_shop_provider");
            if (rawSaved) {
              const parsed = JSON.parse(rawSaved);
              if (parsed?.shopId) savedShopId = String(parsed.shopId);
              if (parsed?.providerId) savedProviderId = String(parsed.providerId);
            }
          }
        } catch (e) { }

        // Resolve Shop selection: saved from session > single item > empty
        const isSavedShopValid =
          savedShopId &&
          shopList.some((s, idx) => String(s.id ?? s.shop_id ?? idx) === savedShopId);

        if (isSavedShopValid) {
          setSelectedShopId(savedShopId);
        } else if (shopList.length === 1) {
          const firstShopId = String(shopList[0].id ?? shopList[0].shop_id ?? 0);
          setSelectedShopId(firstShopId);
        } else {
          setSelectedShopId("");
        }

        // Resolve Provider selection: saved from session > single item > empty
        const isSavedProviderValid =
          savedProviderId &&
          providers.some((p) => String(p.id) === savedProviderId);

        if (isSavedProviderValid) {
          setSelectedServiceProvider(savedProviderId);
        } else if (providers.length === 1) {
          const firstProviderId = String(providers[0].id);
          setSelectedServiceProvider(firstProviderId);
        } else {
          setSelectedServiceProvider("");
        }

        // // Service is always reset to empty on initial mount so user chooses next service
        // setSelectedService("");
      } catch (err) {
        setShopsError(err.message || "Unable to load shops.");
      } finally {
        setShopsLoading(false);
      }
    }

    detectGpsLocation();
    fetchShops();
  }, []);

  // Automatic trigger: Call getMerchantFormData when BOTH shop and provider are selected
  useEffect(() => {
    if (selectedShopId && selectedServiceProvider) {
      checkMerchantStatus(selectedShopId, selectedServiceProvider);
    } else {
      setOnboardCheck({
        loading: false,
        checked: false,
        isAlreadyOnboard: false,
        status: "",
        merchantLoginId: "",
        error: "",
      });
      // setSelectedService("");
    }
  }, [selectedShopId, selectedServiceProvider]);

  // Load dynamic form schema, dropdown options pool, and prefilled merchant profile data from getMerchantFormData
  async function loadMerchantFormData(shopId, providerId) {
    if (!shopId || !providerId) return;
    setFormDataLoading(true);

    try {
      console.log(">>> [AepsSingleOnBoardingForm] Fetching getMerchantFormData for shop:", shopId, "provider:", providerId);
      const formResponse = await getMerchantFormData({
        shop_id: shopId,
        provider_id: providerId,
      });

      console.log(">>> [AepsSingleOnBoardingForm] getMerchantFormData response:", formResponse);

      if (
        formResponse?.success === false ||
        formResponse?.success === 0 ||
        formResponse?.status === false ||
        formResponse?.response?.status === false
      ) {
        throw new Error(
          formResponse?.message ||
          formResponse?.response?.message ||
          "Failed to fetch merchant registration fields."
        );
      }

      const rawFormData =
        formResponse?.response?.data ||
        formResponse?.data?.data ||
        formResponse?.data ||
        formResponse ||
        {};

      const formPhone = extractPhoneNumberFromResponse(formResponse);
      if (formPhone) {
        setPhoneNumber(formPhone);
      }

      const merchantData =
        (rawFormData && typeof rawFormData === "object" ? rawFormData.merchant : null) ||
        formResponse?.response?.data?.merchant ||
        formResponse?.data?.merchant ||
        formResponse?.merchant ||
        {};

      const onboardFields =
        (rawFormData && typeof rawFormData === "object"
          ? rawFormData.mercahntOnboardFields ||
          rawFormData.merchantOnboardFields ||
          rawFormData.mercahnt_onboard_fields ||
          rawFormData.merchant_onboard_fields ||
          rawFormData.onboardFields
          : null) ||
        formResponse?.response?.data?.mercahntOnboardFields ||
        formResponse?.response?.data?.merchantOnboardFields ||
        formResponse?.data?.mercahntOnboardFields ||
        formResponse?.data?.merchantOnboardFields ||
        {};

      const apiSections =
        Array.isArray(onboardFields?.sections) && onboardFields.sections.length > 0
          ? onboardFields.sections
          : Array.isArray(rawFormData?.sections) && rawFormData.sections.length > 0
            ? rawFormData.sections
            : DEFAULT_SECTIONS;

      console.log(" [AepsSingleOnBoardingForm] Loaded dynamic sections count:", apiSections.length);

      const prefilled = {};
      if (formPhone) {
        prefilled.merchantPhoneNumber = formPhone;
      } else if (merchantData.mobile) {
        prefilled.merchantPhoneNumber = merchantData.mobile;
      }
      if (merchantData.email) prefilled.emailId = merchantData.email;
      if (merchantData.pan_number) prefilled.userPan = merchantData.pan_number;
      if (merchantData.id_number) prefilled.aadhaarNumber = merchantData.id_number;

      if (merchantData.name) {
        const parts = merchantData.name.trim().split(/\s+/);
        prefilled.firstName = parts[0] || "";
        prefilled.lastName = parts.slice(1).join(" ") || "";
      }

      apiSections.forEach((sec) => {
        (sec.fields || []).forEach((f) => {
          if (f.value !== undefined && f.value !== null && f.value !== "") {
            prefilled[f.name] = f.value;
          }
        });
      });

      if (formPhone && !prefilled.merchantPhoneNumber) {
        prefilled.merchantPhoneNumber = formPhone;
      }

      setForm((prev) => ({
        ...prev,
        ...prefilled,
      }));

      const initialPrefilledSet = new Set();
      Object.keys(prefilled).forEach((key) => {
        const val = prefilled[key];
        if (val !== undefined && val !== null && String(val).trim() !== "") {
          initialPrefilledSet.add(key);
        }
      });
      setPrefilledFields(initialPrefilledSet);
      setDynamicSections(apiSections);
      setOptionsPool(onboardFields);
    } catch (err) {
      console.error("loadMerchantFormData error:", err);
      const errMsg =
        err?.message ||
        err?.data?.message ||
        err?.response?.data?.message ||
        "Failed to fetch merchant registration fields.";
      setError(errMsg);
    } finally {
      setFormDataLoading(false);
    }
  }

  // Status Check & Form Pre-population
  async function checkMerchantStatus(shopId, providerId) {
    setOnboardCheck((prev) => ({ ...prev, loading: true, error: "" }));
    setFormDataLoading(true);
    setError("");

    try {
      // Robust boolean helper
      const parseBooleanFlag = (val) => {
        if (val === true || val === 1 || val === "1") return true;
        if (typeof val === "string") {
          const s = val.trim().toLowerCase();
          return s === "true" || s === "yes" || s === "1";
        }
        return false;
      };

      // 1. Initial Call: Lightweight Onboarding Status Endpoint
      const statusResponse = await getMerchantOnboardingStatus({
        shop_id: shopId,
        provider_id: providerId,
      });

      // 2. Action-based handling when backend provides an explicit action
      if (statusResponse?.action) {
        const actionResult = handleAepsOnboardingAction(statusResponse.action, statusResponse, {
          router,
          setViewStage,
          loadMerchantFormData,
          setError,
          shopId,
          providerId,
          detectGpsLocation,
          setOnboardCheck,
        });

        // If status is false or not AEPS_READY, return early according to action
        if (statusResponse.status !== true && statusResponse.action !== "AEPS_READY") {
          const isReq = statusResponse.action === "AEPS_ONBOARDING_REQUIRED";
          const checkRes = {
            loading: false,
            checked: true,
            action: statusResponse.action,
            status: isReq ? "onboarding_required" : actionResult.stage,
            isAlreadyOnboard: !isReq && (statusResponse.data?.is_merchant_already_onboard ?? false),
            error: statusResponse.message || "",
          };
          setError(statusResponse.message || "");
          setOnboardCheck(checkRes);
          return checkRes;
        }
      } else if (
        !statusResponse ||
        statusResponse.success === false ||
        statusResponse.success === 0 ||
        statusResponse.status === false ||
        statusResponse.response?.status === false
      ) {
        const errorMsg =
          statusResponse?.message ||
          statusResponse?.response?.message ||
          statusResponse?.error ||
          "Failed to fetch onboarding status.";
        throw new Error(errorMsg);
      }

      const rawStatusData = statusResponse ?? {};

      const isAlreadyOnboard =
        parseBooleanFlag(statusResponse?.is_merchant_already_onboard) ||
        parseBooleanFlag(statusResponse?.response?.is_merchant_already_onboard) ||
        parseBooleanFlag(rawStatusData?.is_merchant_already_onboard) ||
        parseBooleanFlag(statusResponse?.is_already_onboard) ||
        parseBooleanFlag(rawStatusData?.is_already_onboard);

      const twoFaStatus =
        parseBooleanFlag(statusResponse?.two_fa_status) ||
        parseBooleanFlag(statusResponse?.response?.two_fa_status) ||
        parseBooleanFlag(rawStatusData?.two_fa_status) ||
        false;

      const onBoardingStatus = String(
        statusResponse?.on_boarding_status ??
        statusResponse?.onboarding_status ??
        statusResponse?.response?.on_boarding_status ??
        rawStatusData?.on_boarding_status ??
        rawStatusData?.onboarding_status ??
        statusResponse?.status ??
        ""
      ).toLowerCase().trim();

      let phone =
        statusResponse?.data?.merchantPhoneNumber || extractPhoneNumberFromResponse(statusResponse) || "";

      const mLoginId =
        statusResponse?.merchant_login_id ||
        statusResponse?.response?.merchant_login_id ||
        rawStatusData?.merchant_login_id ||
        rawStatusData?.login_id ||
        phone ||
        "";

      if (mLoginId) {
        setMerchantLoginId(mLoginId);
      }
      if (phone) {
        setPhoneNumber(phone);
      }

      const refNoFromGet =
        statusResponse?.fingpayTransactionId ||
        statusResponse?.response?.fingpayTransactionId ||
        rawStatusData?.fingpayTransactionId ||
        statusResponse?.reference_no ||
        statusResponse?.response?.reference_no ||
        rawStatusData?.reference_no ||
        statusResponse?.reference_id ||
        rawStatusData?.reference_id ||
        "";

      if (refNoFromGet) {
        setTwoFaRefNo(refNoFromGet);
      }

      // Extract dynamic AEPS bank list from getMerchantOnboardingStatus

      const rawBanks =
        rawStatusData?.aaeps_pay_banking_list || [];

      const parsedBanks = Array.isArray(rawBanks)
        ? rawBanks
          .filter((b) => b && (b.activeFlag === 1 || b.activeFlag === "1" || b.activeFlag === undefined))
          .map((b) => ({
            id: b.id ?? b.iinno ?? b.bankName,
            name: b.bankName || b.name || "Unknown Bank",
            iin: b.iinno || b.iin || "",
            short: b.iinno ? `IIN: ${b.iinno}` : "",
            raw: b,
          }))
        : [];


      setBankList(parsedBanks);

      // Extract dynamic Aadhaar Pay bank list from getMerchantOnboardingStatus
      const rawAadhaarPayBanks =
        rawStatusData?.aadhar_pay_banking_list || [];

      const parsedAadhaarPayBanks = Array.isArray(rawAadhaarPayBanks)
        ? rawAadhaarPayBanks
          .filter((b) => b && (b.activeFlag === 1 || b.activeFlag === "1" || b.activeFlag === undefined))
          .map((b) => ({
            id: b.id ?? b.iinno ?? b.bankName,
            name: b.bankName || b.name || "Unknown Bank",
            iin: b.iinno || b.iin || "",
            short: b.iinno ? `IIN: ${b.iinno}` : "",
            raw: b,
          }))
        : [];

      setAadhaarPayBankList(parsedAadhaarPayBanks);

      const isApproved =
        Boolean(isAlreadyOnboard) &&
        (onBoardingStatus === "approved" ||
          onBoardingStatus === "success" ||
          onBoardingStatus === "completed");

      console.log("Parsed getMerchantOnboardingStatus flags:", {
        isAlreadyOnboard,
        isApproved,
        onBoardingStatus,
        twoFaStatus,
        mLoginId,
        refNoFromGet,
        phone,
      });

      // 2. If merchant is NOT approved, fetch dynamic form fields & prefilled values via loadMerchantFormData
      if (!isApproved) {
        console.log("Merchant is not approved. Calling loadMerchantFormData to fetch dynamic schema & prefill...");
        await loadMerchantFormData(shopId, providerId);
      }

      detectGpsLocation();

      const checkResult = {
        loading: false,
        checked: true,
        isAlreadyOnboard,
        status: onBoardingStatus,
        twoFaStatus,
        merchantLoginId: mLoginId,
        phoneNumber: phone,
        merchantPhoneNumber: phone,
        error: "",
      };

      setOnboardCheck(checkResult);
      return checkResult;
    } catch (err) {
      console.error("checkMerchantStatus error:", err);
      const errPayload = err?.data || err?.response?.data || err?.response || {};
      const errMsg =
        errPayload?.message ||
        err?.message ||
        "Failed to check merchant onboarding status.";
      setError(errMsg);

      const errAction = errPayload?.action || err?.code || "";
      if (errAction) {
        handleAepsOnboardingAction(errAction, errPayload, {
          router,
          setViewStage,
          loadMerchantFormData,
          setError,
          shopId,
          providerId,
          detectGpsLocation,
          setOnboardCheck,
        });
      }

      const isOnboardingReq =
        errAction === "AEPS_ONBOARDING_REQUIRED" ||
        errPayload?.data?.is_merchant_already_onboard === false;

      const isAlreadyOnboard =
        errPayload?.data?.is_merchant_already_onboard === true ||
        errPayload?.data?.is_merchant_already_onboard === 1 ||
        errPayload?.data?.is_merchant_already_onboard === "1" ||
        errPayload?.is_merchant_already_onboard === true;

      const errorResult = {
        loading: false,
        checked: true,
        action: errAction,
        isAlreadyOnboard,
        status: isOnboardingReq ? "onboarding_required" : "",
        twoFaStatus: false,
        merchantLoginId: "",
        error: errMsg,
      };
      setOnboardCheck(errorResult);
      return errorResult;
    } finally {
      setFormDataLoading(false);
      setOnboardCheck((prev) => ({ ...prev, loading: false }));
    }
  }

  // Synchronize SubHeader title and Shop Selector with parent Page
  useEffect(() => {
    if (typeof onHeaderUpdate === "function") {
      if (viewStage === "selection") {
        onHeaderUpdate({
          title: "AEPS Services",
          rightElement: (
            <AepsShopSelector
              shops={shops}
              selectedShopId={selectedShopId}
              onSelectShop={(id) => {
                setSelectedShopId(id);
                setError("");
                saveSelectedShopProvider("shopId", id);
              }}
              loading={shopsLoading}
            />
          ),
        });
      } else if (viewStage === "form") {
        onHeaderUpdate({
          title: "Merchant Onboarding",
          rightElement: null,
        });
      } else if (viewStage === "otp") {
        onHeaderUpdate({
          title: "OTP Verification",
          rightElement: null,
        });
      } else if (viewStage === "biometric") {
        onHeaderUpdate({
          title: "Biometric eKYC",
          rightElement: null,
        });
      } else if (viewStage === "2fa") {
        onHeaderUpdate({
          title: "2FA Authentication",
          rightElement: null,
        });
      } else if (viewStage === "upi_qr_status") {
        onHeaderUpdate({
          title: "UPI Cash Withdrawal",
          rightElement: null,
        });
      } else if (viewStage === "success") {
        onHeaderUpdate({
          title: "Application Status",
          rightElement: null,
        });
      }
    }
  }, [viewStage, shops, selectedShopId, shopsLoading, onHeaderUpdate]);

  // Ensure dynamic form schema is loaded whenever the onboarding form stage is active
  useEffect(() => {
    if (viewStage === "form" && selectedShopId && selectedServiceProvider) {
      loadMerchantFormData(selectedShopId, selectedServiceProvider);
    }
  }, [viewStage, selectedShopId, selectedServiceProvider]);

  // Background auto-capture of user location (no visible fields)
  function detectGpsLocation() {
    if (typeof window === "undefined" || !navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setGpsCoords({  
          latitude: String(latitude.toFixed(6)),
          longitude: String(longitude.toFixed(6)),
        });
      },
      (err) => {
        console.warn("GPS auto-detection skipped:", err?.message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setError("");
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  // Case 1: isAlreadyOnboard && status === 'approved' -> Launch selected AEPS service
  // Case 2: !isAlreadyOnboard -> Open Single Continuous Profile Form from the start
  // Case 3: status === 'pending' || status === 'processing' -> Trigger sendMerchantOnboardingOtp with merchant_login_id -> Open OTP screen
  async function handleContinueFromSelection() {
    if (!selectedServiceProvider) {
      setError("Please select a service provider.");
      return;
    }
    if (!selectedShopId) {
      setError("Please select a merchant shop.");
      return;
    }

    // Ensure we have fresh, accurate status
    let currentCheck = onboardCheck;
    if (!currentCheck.checked || currentCheck.loading) {
      const freshRes = await checkMerchantStatus(selectedShopId, selectedServiceProvider);
      if (freshRes) {
        currentCheck = freshRes;
      }
    }

    const isOnboardingRequired =
      currentCheck?.action === "AEPS_ONBOARDING_REQUIRED" ||
      currentCheck?.status === "onboarding_required" ||
      !currentCheck?.isAlreadyOnboard;

    if (currentCheck.error && !isOnboardingRequired) {
      setError(currentCheck.error);
      return;
    }

    const status = String(currentCheck.status || "").toLowerCase().trim();
    const isApproved =
      Boolean(currentCheck.isAlreadyOnboard) &&
      (status === "approved" || status === "success" || status === "completed");

    const isPendingOrProcessing =
      status === "pending" ||
      status === "processing" ||
      status.includes("pending") ||
      status.includes("process") ||
      (Boolean(currentCheck.isAlreadyOnboard) && !isApproved);

    console.log("handleContinueFromSelection evaluation:", {
      status,
      isApproved,
      isPendingOrProcessing,
      isAlreadyOnboard: currentCheck.isAlreadyOnboard,
      merchantLoginId: currentCheck.merchantLoginId,
    });

    // CASE 1: Merchant is Approved -> Proceed directly to chosen service
    if (isApproved) {
      if (!selectedService) {
        setError("Please choose an AEPS service to continue.");
        return;
      }
      if (typeof onSubmit === "function") {
        onSubmit({
          service: selectedService,
          shop_id: selectedShopId,
          provider_id: selectedServiceProvider,
        });
      }
      return;
    }

    // CASE 2: In-Progress / Pending / Processing / Already Onboarded but not approved:
    // MUST ROUTE DIRECTLY TO OTP (Checked BEFORE opening the form!)
    if (isPendingOrProcessing) {
      setSubmitting(true);
      setError("");

      try {
        const mLoginId =
          currentCheck.merchantLoginId ||
          merchantLoginId ||
          form.merchantPhoneNumber ||
          phoneNumber ||
          currentCheck.phoneNumber;

        const resolvedPhone =
          phoneNumber ||
          currentCheck.phoneNumber ||
          currentCheck.merchantPhoneNumber ||
          form.merchantPhoneNumber ||
          "";

        if (resolvedPhone && !phoneNumber) {
          setPhoneNumber(resolvedPhone);
        }

        const currentLat = gpsCoords.latitude || form.shopLatitude || form.latitude || "";
        const currentLng = gpsCoords.longitude || form.shopLongitude || form.longitude || "";

        console.log("Triggering sendMerchantOnboardingOtp for pending merchant:", {
          mLoginId,
          resolvedPhone,
        });

        const otpRes = await sendMerchantOnboardingOtp({
          provider_id: selectedServiceProvider,
          shop_id: selectedShopId,
          action: "send",
          merchant_login_id: mLoginId,
          latitude: currentLat,
          longitude: currentLng,
        });

        console.log("sendMerchantOnboardingOtp response:", otpRes);

        if (otpRes?.success === 0 || otpRes?.success === false || otpRes?.status === false) {
          throw new Error(otpRes?.message || "Failed to send onboarding OTP.");
        }

        const otpReturnedPhone = extractPhoneNumberFromResponse(otpRes);
        if (otpReturnedPhone) {
          setPhoneNumber(otpReturnedPhone);
        }

        const txnInfo = extractTxnData(otpRes);
        setOtpTxnData(txnInfo);
        setMerchantLoginId(mLoginId);
        setViewStage("otp");
      } catch (err) {
        console.error("OTP send error on continue:", err);
        setError(err?.message || "Failed to send verification OTP. Please try again.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // CASE 3: Fresh / Not Onboarded -> Open Profile Form
    setError("");
    loadMerchantFormData(selectedShopId, selectedServiceProvider);
    setViewStage("form");
  }

  // Handle Submit of the Single Form -> submit backend -> send OTP -> switch to OTP View
  async function handleSingleFormSubmit(event) {
    if (event && event.preventDefault) event.preventDefault();
    if (submitting) return;

    const payload = buildMerchantPayload({
      form,
      serviceProvider,
      selectedServiceProvider,
      selectedShopId,
      companyType,
      emailId,
      gpsCoords,
    });

    setSubmitting(true);
    setError("");

    try {
      let res;
      if (typeof onSubmit === "function") {
        res = await onSubmit(payload);
      } else {
        res = await submitMerchantAEPSOnboard(payload);
      }

      if (res?.success === 0 || res?.success === false || res?.status === false) {
        throw new Error(
          res?.message ||
          "Failed to submit onboarding details. Please check your inputs and try again."
        );
      }

      const returnedLoginId =
        res?.response?.merchant_login_id ||
        res?.response?.data?.merchant_login_id ||
        form.merchantPhoneNumber;
      setMerchantLoginId(returnedLoginId);


      const currentLat = gpsCoords.latitude || form.shopLatitude || form.latitude || "";
      const currentLng = gpsCoords.longitude || form.shopLongitude || form.longitude || "";

      // Send onboarding OTP with latitude & longitude (action: "send" only)
      const otpRes = await sendMerchantOnboardingOtp({
        provider_id: selectedServiceProvider,
        shop_id: selectedShopId,
        action: "send",
        merchant_login_id: returnedLoginId,
        latitude: currentLat,
        longitude: currentLng,
      });

      console.log("Raw OTP Send Response:", otpRes);

      if (otpRes?.success === 0 || otpRes?.success === false || otpRes?.status === false) {
        throw new Error(otpRes?.message || "Failed to send onboarding OTP.");
      }

      // Extract primary_key_id and encoded_fp_txn_id from OTP API response
      const txnInfo = extractTxnData(otpRes);
      console.log("Extracted OTP Txn Info:", txnInfo);
      setOtpTxnData(txnInfo);

      // Advance to clean OTP Verification view
      setViewStage("otp");
    } catch (err) {
      console.error("Onboarding submission error:", err);
      setError(
        err?.message ||
        "Failed to submit onboarding form. Please verify your details and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Biometric eKYC Handler (merchantBiometricEkyc)
  async function handleBiometricEkycSubmission({ captureResponse, pidXml } = {}) {
    let finalCapture = captureResponse || pidXml;
    if (typeof finalCapture === "string") {
      finalCapture = convertPidXmlToCaptureResponse(finalCapture);
    }

    if (!finalCapture || typeof finalCapture !== "object") {
      setError("Biometric capture data is missing. Please scan your fingerprint again.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const pKey = otpTxnData.primary_key_id;
      const fpTxn = otpTxnData.encoded_fp_txn_id;
      const mLoginId = merchantLoginId || form.merchantPhoneNumber || "";

      console.log(">>> [AepsSingleOnBoardingForm] Dispatching merchantBiometricEkyc with stringified JSON captureResponse");

      const res = await merchantBiometricEkyc({
        merchant_login_id: mLoginId,
        primary_key_id: pKey,
        encoded_fp_txn_id: fpTxn,
        provider_id: selectedServiceProvider,
        shop_id: selectedShopId,
        captureResponse: JSON.stringify(finalCapture),
      });

      console.log("merchantBiometricEkyc response:", res);

      if (res?.success === 0 || res?.success === false || res?.status === false) {
        throw new Error(res?.message || "Biometric eKYC verification failed. Please try again.");
      }

      const refId =
        res?.response?.data?.reference_id ||
        res?.response?.reference_id ||
        res?.reference_id ||
        res?.data?.id ||
        res?.id ||
        "";
      setSubmittedRefId(refId);

      // Extract fingpayTransactionId from response to pass as reference_no to 2FA when services are accessed
      const fingpayTxnId =
        res?.data?.fingpayTransactionId ||
        res?.response?.data?.fingpayTransactionId ||
        res?.data?.data?.fingpayTransactionId ||
        res?.response?.data?.data?.fingpayTransactionId ||
        res?.fingpayTransactionId ||
        res?.response?.fingpayTransactionId ||
        refId ||
        "";

      console.log("Extracted fingpayTransactionId for future 2FA:", fingpayTxnId);
      setTwoFaRefNo(fingpayTxnId);

      // Mark onboarding as complete and approved so AEPS services are enabled and unlocked
      setOnboardCheck({
        loading: false,
        checked: true,
        isAlreadyOnboard: true,
        status: "approved",
        merchantLoginId: mLoginId,
        phoneNumber,
        merchantPhoneNumber: phoneNumber,
        error: "",
      });

      // Redirect directly to AEPS Services Selection screen
      setViewStage("selection");
    } catch (err) {
      console.error("merchantBiometricEkyc error:", err);
      setError(err?.message || "Biometric eKYC verification failed. Please try again.");
      throw err;
    } finally {
      setSubmitting(false);
    }
  }

  // Merchant 2FA Biometric Handler (merchantTwoFactorAuth)
  async function handleTwoFactorSubmission({ captureResponse, pidXml } = {}) {
    let finalCapture = captureResponse || pidXml;
    if (typeof finalCapture === "string") {
      finalCapture = convertPidXmlToCaptureResponse(finalCapture);
    }

    if (!finalCapture || typeof finalCapture !== "object") {
      setError("Biometric capture data is missing. Please scan your fingerprint again.");
      return;
    }
    const deviceSrNo = extractDeviceSerialNo(pidXml || finalCapture);

    setSubmitting(true);
    setError("");

    try {
      const currentLat = gpsCoords.latitude || form.shopLatitude || form.latitude || "";
      const currentLng = gpsCoords.longitude || form.shopLongitude || form.longitude || "";
      const mLoginId = merchantLoginId || form.merchantPhoneNumber || "";
      const token = useAuthStore.getState()?.token || Cookies.get("authToken") || "";

      console.log(">>> [AepsSingleOnBoardingForm] Dispatching merchantTwoFactorAuth with reference_no:", twoFaRefNo);

      const res = await merchantTwoFactorAuth({
        shop_id: selectedShopId,
        provider_id: selectedServiceProvider,
        merchant_login_id: mLoginId,
        reference_no: twoFaRefNo,
        latitude: currentLat,
        longitude: currentLng,
        token,
        device_srn: deviceSrNo,
        capture_response: JSON.stringify(finalCapture),
      });

      console.log("merchantTwoFactorAuth response:", res);

      if (res?.success === 0 || res?.success === false || res?.status === false) {
        throw new Error(res?.message || "Merchant 2FA authentication failed. Please try again.");
      }

      // Mark merchant onboarding and daily 2FA as approved
      setOnboardCheck((prev) => ({
        ...prev,
        loading: false,
        checked: true,
        isAlreadyOnboard: true,
        status: "approved",
        twoFaStatus: true,
        merchantLoginId: mLoginId,
        phoneNumber,
        merchantPhoneNumber: phoneNumber,
        error: "",
      }));

      // Redirect back to AEPS Selection screen so merchant can immediately select and use services
      setViewStage("selection");
    } catch (err) {
      console.error("merchantTwoFactorAuth error:", err);
      setError(err?.message || "Merchant 2FA verification failed. Please try again.");
      throw err;
    } finally {
      setSubmitting(false);
    }
  }

  // STAGE: OTP Verification View
  if (viewStage === "otp") {
    return (
      <div className="p-4 sm:p-8">
        <AepsOtpVerification
          phoneNumber={
            phoneNumber ||
            onboardCheck.phoneNumber ||
            onboardCheck.merchantPhoneNumber ||
            form.merchantPhoneNumber ||
            ""
          }
          shopId={selectedShopId}
          providerId={selectedServiceProvider}
          merchantLoginId={merchantLoginId || onboardCheck.merchantLoginId}
          primary_key_id={otpTxnData.primary_key_id}
          encoded_fp_txn_id={otpTxnData.encoded_fp_txn_id}
          onVerified={(otpVal, updatedTxn) => {
            setVerifiedOtp(otpVal);
            if (updatedTxn) {
              setOtpTxnData(updatedTxn);
            }
            setViewStage("biometric");
          }}
          onBack={() => {
            setViewStage("form");
          }}
        />
      </div>
    );
  }

  // STAGE: Biometric Verification View (eKYC)
  if (viewStage === "biometric") {
    return (
      <div className="p-4 sm:p-8">
        <AepsBiometricVerification
          key="biometric_ekyc"
          mode="ekyc"
          scanButtonText="Scan Fingerprint"
          merchantName={`${form.firstName} ${form.lastName}`.trim()}
          submitting={submitting}
          onBack={() => {
            setError("");
            setViewStage("otp");
          }}
          onComplete={async ({ captureResponse, pidXml }) => {
            await handleBiometricEkycSubmission({ captureResponse, pidXml });
          }}
        />
      </div>
    );
  }

  // STAGE: 2FA Biometric Authentication View (Reusing AepsBiometricVerification)
  if (viewStage === "2fa") {
    const isApprovedMerchant =
      onboardCheck.isAlreadyOnboard &&
      (onboardCheck.status === "approved" ||
        onboardCheck.status === "success" ||
        onboardCheck.status === "completed");

    return (
      <div className="p-4 sm:p-8">
        <AepsBiometricVerification
          key="biometric_2fa"
          mode="2fa"
          title="Merchant 2FA Authentication"
          subtitle="Place your finger on scanner to complete daily 2FA verification"
          badgeText="● Two-Factor Auth (2FA)"
          scanButtonText="Start 2FA Scanning"
          submitButtonText="Verify 2FA & Activate Services"
          backButtonText={isApprovedMerchant ? "Back to Services" : "Back to Biometric eKYC"}
          merchantName={`${form.firstName} ${form.lastName}`.trim()}
          submitting={submitting}
          onBack={() => {
            setError("");
            if (isApprovedMerchant) {
              setViewStage("selection");
            } else {
              setViewStage("biometric");
            }
          }}
          onComplete={async ({ captureResponse, pidXml }) => {
            await handleTwoFactorSubmission({ captureResponse, pidXml });
          }}
        />
      </div>
    );
  }

  // STAGE: Success Confirmation View
  if (viewStage === "success") {
    return (
      <div className="p-4 sm:p-8">
        <AepsSuccessView
          merchantName={`${form.firstName} ${form.lastName}`.trim()}
          referenceId={submittedRefId}
          onReset={() => {
            setViewStage("selection");
            setVerifiedOtp("");
          }}
        />
      </div>
    );
  }

  return (
    <div className="p-3 sm:py-3">
      <div className="mx-auto max-w-4xl">
        {/* STEP 1: Redesigned Single-Page Selection Screen */}
        {viewStage === "selection" && (
          <AepsServiceSelection
            shops={shops}
            selectedShopId={selectedShopId}
            onSelectShop={(id) => {
              setSelectedShopId(id);
              setError("");
              saveSelectedShopProvider("shopId", id);
            }}
            serviceProviders={serviceProvider}
            selectedServiceProvider={selectedServiceProvider}
            onSelectServiceProvider={(id) => {
              setSelectedServiceProvider(id);
              setError("");
              saveSelectedShopProvider("providerId", id);
            }}
            selectedService={selectedService}
            onSelectService={(srvId) => {
              setSelectedService(srvId);
              setError("");
            }}
            onContinue={handleContinueFromSelection}
            onSubmitTransaction={handleCustomerServiceTransaction}
            onSubmitUpiWithdrawal={initiateUpiCashWithdrawal}
            onGenerateTransactionOtp={handleGenerateTransactionOtp}
            onInitiateMerchant2Fa={() => {
              setError("");
              setViewStage("2fa");
            }}
            bankList={selectedService === "aadhaar_pay" ? aadhaarPayBankList : bankList}
            loading={formDataLoading || shopsLoading || onboardCheck.loading || submitting}
            error={error || shopsError || onboardCheck.error}
            onboardCheck={onboardCheck}
          />
        )}

        {/* STEP 1.5: Reusable AEPS Transaction Result Screen */}
        {viewStage === "transaction_result" && (
          <AepsTransactionResult
            resultData={transactionResult?.response}
            service={transactionResult?.service || selectedService}
            transactionContext={transactionResult?.transactionData}
            onNewTransaction={() => {
              setTransactionResult(null);
              setError("");
              setViewStage("selection");
            }}
          />
        )}

        {/* STEP 1.6: UPI Cash Withdrawal QR & 10s Polling Status Screen */}
        {viewStage === "upi_qr_status" && (
          <AepsUpiQrStatusView
            upiTxn={upiTxn}
            secondsLeft={secondsLeft}
            isQrExpired={isQrExpired}
            onCheckStatusNow={checkStatusNow}
            onReset={resetUpiWithdrawal}
          />
        )}

        {/* Modal: Onboarding Step Status (Profile KYC / 2FA OTP / Biometric) */}
        <AepsOnboardingStatusModal
          isOpen={statusModalOpen}
          onClose={() => setStatusModalOpen(false)}
          providerName={
            serviceProvider.find(
              (p) => String(p.id) === String(selectedServiceProvider)
            )?.api_name || "Fingpay"
          }
          shopName={
            shops.find(
              (s, idx) => String(s.id ?? s.shop_id ?? idx) === String(selectedShopId)
            )?.shop_name || "Merchant Shop"
          }
          serviceName={
            AEPS_SERVICES.find((s) => s.id === selectedService)?.title
          }
          status={onboardingStatus}
          loading={formDataLoading || statusLoading}
          onContinueOnboarding={handleContinueFromSelection}
          onProceedToService={() => {
            setStatusModalOpen(false);
            if (typeof onSubmit === "function") {
              onSubmit({
                service: selectedService,
                shop_id: selectedShopId,
                provider_id: selectedServiceProvider,
              });
            }
          }}
        />

        {/* STEP 2: Single Continuous Unified Form */}
        {viewStage === "form" && (
          <AepsMerchantRegistrationForm
            form={form}
            onUpdateField={updateField}
            dynamicSections={dynamicSections}
            optionsPool={optionsPool}
            prefilledFields={prefilledFields}
            submitting={submitting}
            error={error}
            onError={setError}
            onSubmit={handleSingleFormSubmit}
            onBack={() => {
              setError("");
              setViewStage("selection");
            }}
          />
        )}
      </div>
    </div>
  );
}
