/**
 * Centralized AEPS Action Handler
 * Processes action codes returned by getMerchantOnboardingStatus and other AEPS APIs
 * when status is false or an explicit action is demanded.
 */
function redirectWithMessage(router, path, message, setError) {
  if (typeof setError === "function") {
    setError(message);
  }

  if (router && typeof router.push === "function") {
    // Give the user time to read the message before redirecting.
    setTimeout(() => {
      router.push(path);
    }, 3000);
  }
}

export function handleAepsOnboardingAction(action, response, context = {}) {
  const {
    router,
    setViewStage,
    loadMerchantFormData,
    setError,
    shopId,
    providerId,
    detectGpsLocation,
    setOnboardCheck,
  } = context;

  const message =
    response?.message ||
    response?.response?.message ||
    "Action required.";

  switch (action) {
    case "AEPS_READY":
      if (typeof setError === "function") setError("");
      return { handled: true, stage: "ready" };

    case "AEPS_ONBOARDING_REQUIRED":
      if (typeof setError === "function") setError(message);
      if (typeof setOnboardCheck === "function") {
        setOnboardCheck((prev) => ({
          ...prev,
          checked: true,
          action: "AEPS_ONBOARDING_REQUIRED",
          isAlreadyOnboard: false,
          status: "onboarding_required",
          error: message,
        }));
      }
      if (typeof loadMerchantFormData === "function" && shopId && providerId) {
        loadMerchantFormData(shopId, providerId);
      }
      if (typeof detectGpsLocation === "function") {
        detectGpsLocation();
      }
      return { handled: true, stage: "onboarding_required" };

    case "AEPS_2FA_REQUIRED":
      if (typeof setError === "function") setError(message);
      if (typeof setOnboardCheck === "function") {
        setOnboardCheck((prev) => ({
          ...prev,
          checked: true,
          isAlreadyOnboard: true,
          twoFaStatus: false,
          error: message,
        }));
      }
      if (typeof setViewStage === "function") {
        setViewStage("2fa");
      }
      return { handled: true, stage: "2fa" };

    case "AEPS_ONBOARDING_PENDING":
      if (typeof setError === "function") setError(message);
      if (typeof setOnboardCheck === "function") {
        setOnboardCheck((prev) => ({
          ...prev,
          checked: true,
          isAlreadyOnboard: true,
          status: "pending",
          error: message,
        }));
      }
      return { handled: true, stage: "pending" };

    case "AEPS_ONBOARDING_REJECTED":
      if (typeof setError === "function") setError(message);
      if (typeof setOnboardCheck === "function") {
        setOnboardCheck((prev) => ({
          ...prev,
          checked: true,
          isAlreadyOnboard: false,
          status: "rejected",
          error: message,
        }));
      }
      return { handled: true, stage: "rejected" };

    case "LOGIN_REQUIRED":
      if (typeof setError === "function") setError(message);
      if (router && typeof router.push === "function") {
        router.push("/sso");
      }
      return { handled: true, stage: "redirect" };

    case "USER_KYC_REQUIRED":
    case "USER_KYC_DATA_REQUIRED":
      if (typeof setError === "function") setError(message);
      if (router && typeof router.push === "function") {
        router.push("/profile/kyc-docs");
      }
      return { handled: true, stage: "redirect" };

    case "SHOP_KYC_REQUIRED":
    case "SHOP_STATUS_PENDING":
      redirectWithMessage(
    router,
    "/profile/kyc-docs",
    message,
    setError
  );
      return { handled: true, stage:"redirect_pending" };

    default:
      // For any other error action (PROVIDER_NOT_FOUND, AEPS_INACTIVE, MPIN_NOT_SET, MPIN_LOCKED, etc.)
      // Always display the exact backend API message directly in the UI without extra custom messages
      if (typeof setError === "function") setError(message);
      if (typeof setOnboardCheck === "function") {
        setOnboardCheck((prev) => ({
          ...prev,
          checked: true,
          error: message,
        }));
      }
      return { handled: false, stage: "error" };
  }
}
