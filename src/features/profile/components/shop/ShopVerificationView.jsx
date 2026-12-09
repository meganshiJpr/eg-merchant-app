"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  submitShopVerification,
  isDefaultKyc,
  updateMerchantShop,
  getStateDropdown,
  getCityDropdownByStateId,
  generateCaptcha,
  sendAadharOtp,
} from "@/features/profile/api";

export const SHOP_CONSTITUTIONS = [
  {
    id: "sole_proprietorship",
    label: "Sole Proprietorship",
    requiredField: null,
  },
  {
    id: "partnership_firm",
    label: "Partnership Firm",
    requiredField: "firm_reg_no",
    fieldLabel: "Firm Registration Number",
    placeholder: "Enter Firm Registration Number",
  },
  {
    id: "llp",
    label: "Limited Liability Partnership (LLP)",
    requiredField: null,
  },
  {
    id: "private_limited",
    label: "Private Limited",
    requiredField: "cin",
    fieldLabel: "CIN Number",
    placeholder: "e.g. U12345MH2020PTC123456",
  },
];

const createEmptyShop = (id) => ({
  id: id || Date.now(),
  shopName: "",
  shopType: "Sole Proprietorship",
  panNumber: "",
  registrationNumber: "",
  gstNumber: "",
  state: "",
  stateId: "",
  city: "",
  cityId: "",
  citiesList: [],
  loadingCities: false,
  location: null,
  useMerchantKyc: false,
  aadharNumber: "",
  captchaInput: "",
  captchaSessionId: "",
  captchaImg: "",
  captchaCode: "",
  loadingCaptcha: false,
  otpSent: false,
  aadhaarOtp: "",
  sendingOtp: false,
});

export function ShopVerificationView() {
  const router = useRouter();
  const [shops, setShops] = useState([createEmptyShop(1)]);
  const [activeShopIndex, setActiveShopIndex] = useState(0);

  const [statesList, setStatesList] = useState([]);
  const [loadingStates, setLoadingStates] = useState(false);

  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [retryingShopName, setRetryingShopName] = useState("");
  const [isRetryMode, setIsRetryMode] = useState(false);
  const [retryShopId, setRetryShopId] = useState(null);

  const [hasDefaultKyc, setHasDefaultKyc] = useState(false);
  const [checkingDefaultKyc, setCheckingDefaultKyc] = useState(true);

  const currentShop = shops[activeShopIndex] || shops[0];

  useEffect(() => {
    if (typeof window === "undefined") return;
    const editRaw = sessionStorage.getItem("edit_shop_data");
    if (!editRaw) return;

    try {
      const parsed = JSON.parse(editRaw);
      sessionStorage.removeItem("edit_shop_data");

      setIsRetryMode(true);
      if (parsed.shop_id) {
        setRetryShopId(String(parsed.shop_id));
      }

      if (parsed.shop_name) {
        setRetryingShopName(parsed.shop_name);
      }

      const stateIdVal = String(parsed.state || parsed.state_id || "");
      const stateNameVal = parsed.state_name || parsed.state || "";
      const cityIdVal = String(parsed.city || parsed.city_id || "");
      const cityNameVal = parsed.city_name || parsed.city || "";
      const regNum =
        parsed.cin ||
        parsed.firm_register_num ||
        parsed.firm_reg_no ||
        parsed.registrationNumber ||
        parsed.registration_number ||
        "";

      const locObj =
        parsed.latitude && parsed.longitude
          ? {
            latitude: parseFloat(parsed.latitude),
            longitude: parseFloat(parsed.longitude),
            address:
              parsed.full_address ||
              `Lat: ${parsed.latitude}, Lon: ${parsed.longitude}`,
            city: parsed.city_name || "",
            state: parsed.state_name || "",
            accuracy: null,
          }
          : null;

      const prefilledShop = {
        id: parsed.shop_id || 1,
        shopId: parsed.shop_id || null,
        shopName: parsed.shop_name || "",
        shopType: parsed.shop_type || "Sole Proprietorship",
        panNumber: parsed.pan || parsed.pan_number || "",
        registrationNumber: regNum,
        gstNumber: parsed.gst_number || "",
        state: stateNameVal,
        stateId: stateIdVal,
        city: cityNameVal,
        cityId: cityIdVal,
        citiesList: [],
        loadingCities: Boolean(stateIdVal),
        location: locObj,
        useMerchantKyc: Boolean(parsed.isDefaultKyc),
        aadharNumber: parsed.aadhar_no || parsed.aadharNumber || "",
        captchaInput: "",
        captchaSessionId: "",
        captchaImg: "",
        captchaCode: "",
        loadingCaptcha: false,
        otpSent: false,
        aadhaarOtp: "",
        sendingOtp: false,
      };

      setShops([prefilledShop]);

      if (stateIdVal) {
        getCityDropdownByStateId({ state_id: stateIdVal })
          .then((res) => {
            const rawCities =
              res?.data?.data ||
              res?.data ||
              res?.cities ||
              res?.city_dropdown_data ||
              res ||
              [];
            const citiesArr = Array.isArray(rawCities) ? rawCities : [];

            const matchedCity = citiesArr.find(
              (c) =>
                String(c.id || c.city_id || "") === String(cityIdVal) ||
                (c.name || c.city_name || String(c)).toLowerCase() ===
                cityNameVal.toLowerCase()
            );

            const resolvedCityId = matchedCity
              ? String(matchedCity.id || matchedCity.city_id || cityIdVal)
              : cityIdVal;
            const resolvedCityName = matchedCity
              ? matchedCity.name || matchedCity.city_name || cityNameVal
              : cityNameVal;

            setShops((prev) => {
              const next = [...prev];
              if (next[0]) {
                next[0] = {
                  ...next[0],
                  cityId: resolvedCityId,
                  city: resolvedCityName,
                  citiesList: citiesArr,
                  loadingCities: false,
                };
              }
              return next;
            });
          })
          .catch((err) => {
            console.error("Failed to load cities for prefilled state:", err);
            setShops((prev) => {
              const next = [...prev];
              if (next[0]) {
                next[0] = {
                  ...next[0],
                  loadingCities: false,
                };
              }
              return next;
            });
          });
      }
    } catch (e) {
      console.warn("Failed to prefill shop data:", e);
    }
  }, []);

  useEffect(() => {
    fetchStates();
  }, []);

  const fetchStates = async () => {
    setLoadingStates(true);
    try {
      const res = await getStateDropdown();
      const raw =
        res?.state_dropwdown ||
        res?.data?.state_dropwdown ||
        res?.data?.data ||
        res?.data ||
        res?.state_dropdown_data ||
        res?.states ||
        [];
      const arr = Array.isArray(raw) ? raw : [];
      setStatesList(arr);

      setShops((prev) => {
        return prev.map((s) => {
          if (s.stateId && (!s.state || s.state === s.stateId)) {
            const match = arr.find(
              (item) => String(item.id || item.state_id || "") === String(s.stateId)
            );
            if (match) {
              return {
                ...s,
                state: match.name || match.state_name || s.state,
              };
            }
          }
          return s;
        });
      });
    } catch (e) {
      console.error("fetchStates error:", e);
    } finally {
      setLoadingStates(false);
    }
  };

  // Check if default KYC is enabled
  useEffect(() => {
    let isMounted = true;
    const checkDefaultKycStatus = async () => {
      setCheckingDefaultKyc(true);
      try {
        const res = await isDefaultKyc();
        console.log("ShopVerificationView: isDefaultKyc response:", res);

        const isDefault = Boolean(
          res?.isDefaultKyc === true || res?.isDefaultKyc === 1);

        if (isMounted) {
          setHasDefaultKyc(isDefault);
        }
      } catch (err) {
        console.error("Failed to check default KYC status:", err);
        if (isMounted) setHasDefaultKyc(false);
      } finally {
        if (isMounted) setCheckingDefaultKyc(false);
      }
    };

    checkDefaultKycStatus();
    return () => {
      isMounted = false;
    };
  }, []);

  const loadCaptchaForShop = async (shopIndex = activeShopIndex) => {
    setShops((prev) => {
      const next = [...prev];
      if (next[shopIndex]) {
        next[shopIndex] = {
          ...next[shopIndex],
          loadingCaptcha: true,
        };
      }
      return next;
    });

    try {
      const res = await generateCaptcha();
      const data = res?.data || res || {};
      const sessionId =
        res?.session_id || data?.session_id || data?.captcha_id || "";
      const img = res?.captcha_img || data?.captcha_img || data?.image || "";
      const code = data?.captcha_code || data?.code || "";

      setShops((prev) => {
        const next = [...prev];
        if (next[shopIndex]) {
          next[shopIndex] = {
            ...next[shopIndex],
            captchaSessionId: sessionId,
            captchaImg: img,
            captchaCode: code,
            loadingCaptcha: false,
          };
        }
        return next;
      });
    } catch (err) {
      console.error("loadCaptcha error:", err);
      setShops((prev) => {
        const next = [...prev];
        if (next[shopIndex]) {
          next[shopIndex] = {
            ...next[shopIndex],
            loadingCaptcha: false,
          };
        }
        return next;
      });
    }
  };

  // Automatically load captcha when Aadhaar flow is required
  useEffect(() => {
    if (
      hasDefaultKyc &&
      !currentShop?.useMerchantKyc &&
      !currentShop?.captchaImg &&
      !currentShop?.loadingCaptcha &&
      !currentShop?.otpSent
    ) {
      loadCaptchaForShop(activeShopIndex);
    }
  }, [hasDefaultKyc, currentShop?.useMerchantKyc, activeShopIndex]);

  const handleStateChange = async (selectedStateId) => {
    const selectedStateObj = statesList.find(
      (s) => String(s.id || s.state_id || "") === String(selectedStateId)
    );
    const stateName = selectedStateObj
      ? selectedStateObj.name || selectedStateObj.state_name || String(selectedStateObj)
      : "";

    setShops((prev) => {
      const next = [...prev];
      next[activeShopIndex] = {
        ...next[activeShopIndex],
        stateId: selectedStateId,
        state: stateName,
        city: "",
        cityId: "",
        citiesList: [],
        loadingCities: Boolean(selectedStateId),
      };
      return next;
    });

    if (!selectedStateId) return;

    try {
      const res = await getCityDropdownByStateId({ state_id: selectedStateId });
      const rawCities =
        res?.data?.data ||
        res?.data ||
        res?.cities ||
        res?.city_dropdown_data ||
        res ||
        [];
      const citiesArr = Array.isArray(rawCities) ? rawCities : [];

      setShops((prev) => {
        const next = [...prev];
        next[activeShopIndex] = {
          ...next[activeShopIndex],
          citiesList: citiesArr,
          loadingCities: false,
        };
        return next;
      });
    } catch (err) {
      console.error("Failed to load cities for state:", selectedStateId, err);
      setShops((prev) => {
        const next = [...prev];
        next[activeShopIndex] = {
          ...next[activeShopIndex],
          citiesList: [],
          loadingCities: false,
        };
        return next;
      });
    }
  };

  // Auto fetch location on page open if current shop doesn't have it
  useEffect(() => {
    if (!currentShop?.location) {
      fetchLocationForActiveShop();
    }
  }, [activeShopIndex]);

  const fetchLocationForActiveShop = () => {
    if (typeof window === "undefined" || !navigator?.geolocation) {
      setLocError("Geolocation is not supported by your browser.");
      return;
    }

    setLocLoading(true);
    setLocError("");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;

        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 8000);

          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
            { signal: controller.signal }
          );
          clearTimeout(timeoutId);

          let address = "Address unavailable";
          let city = "";
          let state = "";
          let pincode = "";

          if (response.ok) {
            const data = await response.json();
            address = data.display_name || address;
            const addrObj = data.address || {};
            city =
              addrObj.city ||
              addrObj.town ||
              addrObj.village ||
              addrObj.suburb ||
              "";
            state = addrObj.state || "";
            pincode = addrObj.postcode || "";
          }

          const locObj = {
            latitude,
            longitude,
            accuracy,
            address,
            city,
            state,
            pincode,
          };

          updateCurrentShop("location", locObj);
          setLocLoading(false);
        } catch (err) {
          console.warn("Reverse geocode failed:", err);
          const fallbackLoc = {
            latitude,
            longitude,
            accuracy,
            address: `Lat: ${latitude.toFixed(5)}, Long: ${longitude.toFixed(5)}`,
            city: "",
            state: "",
            pincode: "",
          };
          updateCurrentShop("location", fallbackLoc);
          setLocLoading(false);
        }
      },
      (err) => {
        console.error("GPS error:", err);
        setLocError(
          "Unable to retrieve GPS coordinates. Please enable location permissions."
        );
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const updateCurrentShop = (field, value) => {
    setShops((prev) => {
      const next = [...prev];
      next[activeShopIndex] = {
        ...next[activeShopIndex],
        [field]: value,
      };
      return next;
    });
  };


  const validateAllShops = () => {
    for (let i = 0; i < shops.length; i++) {
      const shop = shops[i];
      const shopLabel = shops.length > 1 ? `Shop ${i + 1}` : "Shop";

      if (!shop.shopName || shop.shopName.trim() === "") {
        return `Please enter the shop name for ${shopLabel}.`;
      }
      if (!shop.shopType) {
        return `Please select a shop type for ${shopLabel}.`;
      }

      const constitution = SHOP_CONSTITUTIONS.find(
        (c) => c.label === shop.shopType
      );
      if (constitution && constitution.requiredField) {
        if (!shop.registrationNumber || shop.registrationNumber.trim() === "") {
          return `Please enter the ${constitution.fieldLabel} for ${shopLabel}.`;
        }
      }

      // Mandatory PAN Card check
      if (!shop.panNumber || shop.panNumber.trim() === "") {
        return `Please enter the PAN card number for ${shopLabel}.`;
      }
      const panClean = shop.panNumber.trim().toUpperCase();
      const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
      if (!panRegex.test(panClean)) {
        return `Please enter a valid 10-character PAN number (e.g. ABCDE1234F) for ${shopLabel}.`;
      }

      // Optional GSTIN format check
      if (
        shop.gstNumber &&
        shop.gstNumber.trim().length > 0 &&
        shop.gstNumber.trim().length !== 15
      ) {
        return `GSTIN must be 15 characters (or leave it empty) for ${shopLabel}.`;
      }

      // Aadhaar Card Verification Check (only if default KYC is available and merchant KYC not selected)
      if (hasDefaultKyc && !shop.useMerchantKyc) {
        if (!shop.aadharNumber || shop.aadharNumber.trim().length !== 12) {
          return `Please enter a valid 12-digit Aadhaar number for ${shopLabel}.`;
        }
        if (!shop.otpSent) {
          return `Please click "Send Aadhaar OTP" to verify Aadhaar for ${shopLabel}.`;
        }
        if (!shop.aadhaarOtp || shop.aadhaarOtp.trim().length < 4) {
          return `Please enter the Aadhaar OTP received on your mobile for ${shopLabel}.`;
        }
      }

      if (!shop.location || !shop.location.latitude) {
        return `GPS location is required for ${shopLabel}. Please ensure GPS is enabled.`;
      }
      if (!shop.state || !shop.stateId) {
        return `Please select a state for ${shopLabel}.`;
      }
      if (!shop.city) {
        return `Please select a city for ${shopLabel}.`;
      }
    }
    return null;
  };

  const handleSendAadharOtp = async () => {
    setFormError("");

    if (!currentShop.aadharNumber || currentShop.aadharNumber.trim().length !== 12) {
      setFormError("Please enter a valid 12-digit Aadhaar number.");
      return;
    }

    if (!currentShop.captchaInput || currentShop.captchaInput.trim() === "") {
      setFormError("Please enter the security captcha code.");
      return;
    }

    setShops((prev) => {
      const next = [...prev];
      if (next[activeShopIndex]) {
        next[activeShopIndex] = {
          ...next[activeShopIndex],
          sendingOtp: true,
        };
      }
      return next;
    });

    try {
      const res = await sendAadharOtp({
        aadhar_no: currentShop.aadharNumber.trim(),
        captcha: currentShop.captchaInput.trim(),
        session_id: currentShop.captchaSessionId || "",
        data_source: "shop_aadhar",
      });

      console.log("sendAadharOtp response:", res);

      const isSuccess =
        res?.success === 1 ||
        res?.success === true ||
        res?.status === true ||
        res?.status === "SUCCESS" ||
        res?.status === 1 ||
        Boolean(res?.session_id);

      if (isSuccess) {
        setShops((prev) => {
          const next = [...prev];
          if (next[activeShopIndex]) {
            next[activeShopIndex] = {
              ...next[activeShopIndex],
              otpSent: true,
              captchaSessionId: res?.session_id || next[activeShopIndex].captchaSessionId,
              sendingOtp: false,
            };
          }
          return next;
        });
      } else {
        setFormError(
          res?.message || res?.msg || "Failed to send Aadhaar OTP. Please refresh captcha and try again."
        );
        setShops((prev) => {
          const next = [...prev];
          if (next[activeShopIndex]) {
            next[activeShopIndex] = {
              ...next[activeShopIndex],
              sendingOtp: false,
              captchaInput: "",
            };
          }
          return next;
        });
        loadCaptchaForShop(activeShopIndex);
      }
    } catch (err) {
      console.error("sendAadharOtp error:", err);
      setFormError(err?.message || "Failed to send Aadhaar OTP. Please try again.");
      setShops((prev) => {
        const next = [...prev];
        if (next[activeShopIndex]) {
          next[activeShopIndex] = {
            ...next[activeShopIndex],
            sendingOtp: false,
            captchaInput: "",
          };
        }
        return next;
      });
      loadCaptchaForShop(activeShopIndex);
    }
  };

  const handleResetAadhaarOtp = () => {
    setShops((prev) => {
      const next = [...prev];
      if (next[activeShopIndex]) {
        next[activeShopIndex] = {
          ...next[activeShopIndex],
          otpSent: false,
          aadhaarOtp: "",
          captchaInput: "",
        };
      }
      return next;
    });
    loadCaptchaForShop(activeShopIndex);
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setFormError("");

    const validationError = validateAllShops();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);

    try {
      const shopToSubmit = shops[0] || currentShop;
      const constObj = SHOP_CONSTITUTIONS.find(
        (c) => c.label === shopToSubmit.shopType
      );
      const regValue =
        shopToSubmit.registrationNumber?.trim().toUpperCase() || null;

      const baseShopData = {
        shop_name: shopToSubmit.shopName.trim(),
        shop_type: shopToSubmit.shopType,
        pan_number: shopToSubmit.panNumber.trim().toUpperCase(),
        cin: constObj?.requiredField === "cin" ? regValue : null,
        firm_reg_no:
          constObj?.requiredField === "firm_reg_no" ? regValue : null,
        gst_number: shopToSubmit.gstNumber?.trim().toUpperCase() || null,
        state: shopToSubmit.state || null,
        state_id: shopToSubmit.stateId || null,
        city: shopToSubmit.city || null,
        city_id: shopToSubmit.cityId || null,
        lat: shopToSubmit.location?.latitude ?? null,
        lon: shopToSubmit.location?.longitude ?? null,
        accuracy: shopToSubmit.location?.accuracy ?? null,
        base_address: shopToSubmit.location?.address || "",
        full_address: [
          shopToSubmit.location?.address,
          shopToSubmit.city,
          shopToSubmit.state,
        ]
          .filter(Boolean)
          .join(", "),
        submitted_at: new Date().toISOString(),
      };

      let kycPayload = {};
      if (hasDefaultKyc) {
        kycPayload = {
          isDefaultKyc: Boolean(shopToSubmit.useMerchantKyc),
        };

        if (!shopToSubmit.useMerchantKyc) {
          kycPayload.aadhar_no = shopToSubmit.aadharNumber?.trim() || "";
          kycPayload.session_id = shopToSubmit.captchaSessionId || "";
          kycPayload.otp = shopToSubmit.aadhaarOtp?.trim() || "";
        }
      }

      const finalShopData = {
        ...baseShopData,
        ...kycPayload,
      };

      let res;
      const targetShopId =
        retryShopId ||
        shopToSubmit?.shopId ||
        (isRetryMode ? shops[0]?.id : null);

      if (isRetryMode && targetShopId) {
        const updatePayload = {
          shop_id: String(targetShopId),
          ...finalShopData,
        };
        console.log(
          "[Shop Verification] Retrying: Calling updateMerchantShop with payload:",
          updatePayload
        );
        res = await updateMerchantShop(updatePayload);
      } else {
        console.log(
          "[Shop Verification] New shop: Calling submitShopVerification with payload:",
          finalShopData
        );
        res = await submitShopVerification(finalShopData);
      }

      if (res?.success || res?.status) {
        setSubmitSuccess(true);
        setTimeout(() => {
          router.push("/profile/kyc-docs");
        }, 1800);
      } else {
        setFormError(
          res?.message || "Failed to submit shop verification. Please retry."
        );
      }
    } catch (err) {
      console.error("[Shop Verification] Error:", err);
      setFormError(
        err?.message || "An unexpected error occurred during submission."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormAction = (e) => {
    e.preventDefault();
    setFormError("");

    if (hasDefaultKyc && !currentShop.useMerchantKyc && !currentShop.otpSent) {
      handleSendAadharOtp();
    } else {
      handleSubmit(e);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-4 p-4 pb-12">
        {/* Multi-Shop Tab Switcher Card */}


        {submitSuccess ? (
          <div className="my-8 flex flex-col items-center justify-center rounded-3xl border border-border bg-surface p-8 text-center shadow-xs">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-soft text-teal">
              <svg viewBox="0 0 24 24" className="h-8 w-8 fill-current">
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
              </svg>
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-text">
              Shop Verification Submitted!
            </h3>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-orange-soft px-3.5 py-1 text-xs font-semibold text-orange">
              Status: Processing
            </div>
          </div>
        ) : (
          <form onSubmit={handleFormAction} noValidate className="flex flex-col gap-4">
            {/* {formError && (
              <div className="rounded-xl border border-accent/20 bg-accent-soft p-3.5 text-[13px] font-semibold text-accent">
                {formError}
              </div>
            )} */}

            {retryingShopName && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-orange/20 bg-orange-soft p-3.5 text-[12px] font-medium text-orange">
                <svg viewBox="0 0 20 20" className="h-4 w-4 flex-none fill-current">
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>
                  Re-submitting details for <strong>{retryingShopName}</strong>. Existing information has been pre-populated — please update any required details and submit.
                </span>
              </div>
            )}

            {/* Section 1: Basic Information */}
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-2xs">
              <div className="flex items-center gap-2 border-b border-border/60 pb-3">
                <div>
                  <h4 className="font-display text-sm font-bold text-text">
                    Basic Shop Information
                  </h4>
                  <p className="text-[11px] text-text-3">
                    Enter the registered name and category of this outlet
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-4">
                {/* Shop Name */}
                <div>
                  <label className="text-[12px] font-bold text-text">
                    Shop Name <span className="text-accent">*</span>
                  </label>
                  <input
                    type="text"
                    value={currentShop.shopName}
                    onChange={(e) =>
                      updateCurrentShop("shopName", e.target.value)
                    }
                    placeholder="e.g. Shri Balaji Mobile & Kirana Store"
                    className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-[14px] text-text font-medium outline-none focus:border-primary transition"
                    required
                  />
                </div>

                {/* Shop Type / Constitution & Dynamic Registration Number */}
                {(() => {
                  const activeConstitution = SHOP_CONSTITUTIONS.find(
                    (c) => c.label === currentShop.shopType
                  );
                  const isRequired = Boolean(activeConstitution?.requiredField);

                  return (
                    <div
                      className={`grid grid-cols-1 gap-4 ${isRequired ? "sm:grid-cols-2" : ""
                        }`}
                    >
                      {/* Shop Type Dropdown */}
                      <div>
                        <label className="text-[12px] font-bold text-text">
                          Shop Type / Constitution <span className="text-accent">*</span>
                        </label>
                        <select
                          value={currentShop.shopType}
                          onChange={(e) => {
                            const newType = e.target.value;
                            setShops((prev) => {
                              const next = [...prev];
                              next[activeShopIndex] = {
                                ...next[activeShopIndex],
                                shopType: newType,
                                registrationNumber: "",
                              };
                              return next;
                            });
                          }}
                          className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-[13px] text-text font-medium outline-none focus:border-primary transition cursor-pointer"
                          required
                        >
                          {SHOP_CONSTITUTIONS.map((c) => (
                            <option key={c.id} value={c.label}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Dynamic Registration Number Input (only rendered if required for this type) */}
                      {isRequired && (
                        <div>
                          <label className="text-[12px] font-bold text-text">
                            {activeConstitution.fieldLabel} <span className="text-accent">*</span>
                          </label>
                          <input
                            type="text"
                            value={currentShop.registrationNumber}
                            onChange={(e) =>
                              updateCurrentShop(
                                "registrationNumber",
                                e.target.value.toUpperCase()
                              )
                            }
                            placeholder={activeConstitution.placeholder}
                            className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 font-mono text-[13px] uppercase text-text font-medium outline-none focus:border-primary transition"
                            required
                          />
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-[12px] font-bold text-text">
                        PAN Card Number <span className="text-accent">*</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      maxLength={10}
                      value={currentShop.panNumber}
                      onChange={(e) =>
                        updateCurrentShop(
                          "panNumber",
                          e.target.value.toUpperCase()
                        )
                      }
                      placeholder="e.g. ABCDE1234F"
                      className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 font-mono text-[13px] uppercase text-text font-medium outline-none focus:border-primary transition"
                      required
                    />
                  </div>

                  {/* GST Number */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-[12px] font-bold text-text">
                        GST Number
                      </label>
                      <span className="text-[11px] font-semibold text-text-3">
                        (Optional)
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={15}
                      value={currentShop.gstNumber}
                      onChange={(e) =>
                        updateCurrentShop(
                          "gstNumber",
                          e.target.value.toUpperCase()
                        )
                      }
                      placeholder="e.g. 07AAAAA0000A1Z5"
                      className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 font-mono text-[13px] uppercase text-text font-medium outline-none focus:border-primary transition"
                    />
                  </div>
                </div>



                {/* GPS Shop Address */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-[12px] font-semibold text-text">
                      GPS Shop Address
                    </label>
                  </div>

                  <input
                    type="text"
                    readOnly
                    value={
                      locLoading
                        ? "Fetching location..."
                        : currentShop.location?.address || "Address not available"
                    }
                    className="mt-1 w-full truncate rounded-lg border border-border bg-surface px-3 py-2.5 text-[13px] text-text-2 outline-none disabled:cursor-not-allowed disabled:opacity-80"
                  />

                  {locError && (
                    <p className="mt-1 text-[11px] text-accent">
                      {locError}
                    </p>
                  )}
                </div>

                {/* State & City (Parallel 50% - 50%) */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[12px] font-semibold text-text">
                      State <span className="text-accent">*</span>
                    </label>

                    <select
                      value={currentShop.stateId || ""}
                      onChange={(e) => handleStateChange(e.target.value)}
                      disabled={loadingStates}
                      className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-[13px] text-text outline-none transition focus:border-primary cursor-pointer disabled:opacity-60"
                      required
                    >
                      <option value="">
                        {loadingStates ? "Loading states..." : "Select State"}
                      </option>
                      {statesList.map((s, idx) => {
                        const sId = String(s.id || s.state_id || idx);
                        const sName = s.name || s.state_name || String(s);
                        return (
                          <option key={sId} value={sId}>
                            {sName}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="text-[12px] font-semibold text-text">
                      City <span className="text-accent">*</span>
                    </label>

                    <select
                      value={currentShop.cityId || ""}
                      onChange={(e) => {
                        const selectedCityId = e.target.value;
                        const selectedCityObj = currentShop.citiesList?.find(
                          (c) => String(c.id || c.city_id || "") === String(selectedCityId)
                        );
                        const cityName = selectedCityObj
                          ? selectedCityObj.name || selectedCityObj.city_name || String(selectedCityObj)
                          : "";

                        setShops((prev) => {
                          const next = [...prev];
                          next[activeShopIndex] = {
                            ...next[activeShopIndex],
                            cityId: selectedCityId,
                            city: cityName,
                          };
                          return next;
                        });
                      }}
                      disabled={!currentShop.stateId || currentShop.loadingCities}
                      className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-[13px] text-text outline-none transition focus:border-primary cursor-pointer disabled:opacity-60"
                      required
                    >
                      <option value="">
                        {currentShop.loadingCities
                          ? "Loading cities..."
                          : !currentShop.stateId
                            ? "Select State First"
                            : "Select City"}
                      </option>
                      {currentShop.citiesList?.map((c, idx) => {
                        const cId = String(c.id || c.city_id || idx);
                        const cName =
                          typeof c === "string" ? c : c.name || c.city_name || String(c);
                        return (
                          <option key={cId} value={cId}>
                            {cName}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {/* Merchant KYC Option (Visible only if isDefaultKyc returns true) */}
                {hasDefaultKyc && (
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(currentShop.useMerchantKyc)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        updateCurrentShop("useMerchantKyc", checked);
                        setFormError("");
                      }}
                      className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer accent-primary"
                    />
                    <div>
                      <span className="text-[13px] font-bold text-text">
                        Use as a merchant KYC
                      </span>
                    </div>
                  </label>
                )}

                {/* Aadhaar Verification & Security Captcha (Shown only when isDefaultKyc is true AND merchant KYC is unticked) */}
                {hasDefaultKyc && !currentShop.useMerchantKyc && (
                  <div className="flex flex-col rounded-xl border border-border/80 bg-surface-2/40 p-3 transition-all">
                    <div className="flex items-center justify-between border-border/60">
                      {currentShop.otpSent && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-2.5 py-0.5 text-[11px] font-bold text-teal">
                          <span className="h-1.5 w-1.5 rounded-full bg-teal animate-pulse" />
                          OTP Sent
                        </span>
                      )}
                    </div>

                    {/* Aadhaar Card Number Input */}
                    <div>
                      <label className="text-[12px] font-semibold text-text">
                        Aadhaar Card Number <span className="text-accent">*</span>
                      </label>
                      <input
                        type="text"
                        maxLength={12}
                        disabled={currentShop.otpSent}
                        value={currentShop.aadharNumber || ""}
                        onChange={(e) =>
                          updateCurrentShop(
                            "aadharNumber",
                            e.target.value.replace(/\D/g, "")
                          )
                        }
                        placeholder="Enter 12-digit Aadhaar number"
                        className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 font-mono text-[13px] tracking-wider text-text font-medium outline-none focus:border-primary transition disabled:opacity-60 disabled:cursor-not-allowed"
                      />
                    </div>

                    {/* Captcha Section (Shown before OTP is sent) */}
                    {!currentShop.otpSent ? (
                      <div>
                        <label className="text-[12px] font-semibold text-text">
                          Security Captcha <span className="text-accent">*</span>
                        </label>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="flex h-11 flex-1 items-center justify-center overflow-hidden rounded-xl border border-border bg-white px-3">
                            {currentShop.loadingCaptcha ? (
                              <span className="text-[12px] text-text-3">Loading captcha...</span>
                            ) : currentShop.captchaImg ? (
                              <img
                                src={
                                  currentShop.captchaImg.startsWith("data:")
                                    ? currentShop.captchaImg
                                    : `data:image/jpeg;base64,${currentShop.captchaImg}`
                                }
                                alt="Security Captcha"
                                className="h-full max-h-9 w-auto object-contain"
                              />
                            ) : (
                              <span className="font-mono text-[15px] font-bold tracking-widest text-primary">
                                {currentShop.captchaCode || "CAPTCHA"}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => loadCaptchaForShop(activeShopIndex)}
                            disabled={currentShop.loadingCaptcha}
                            title="Refresh Captcha"
                            className="flex h-11 w-11 flex-none items-center justify-center rounded-xl border border-border bg-surface text-base font-bold text-text hover:bg-surface-2 active:scale-95 transition disabled:opacity-50 cursor-pointer"
                          >
                            ↻
                          </button>
                        </div>
                        <input
                          type="text"
                          value={currentShop.captchaInput || ""}
                          onChange={(e) =>
                            updateCurrentShop("captchaInput", e.target.value)
                          }
                          placeholder="Enter captcha text shown above"
                          className="mt-2 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-[13px] text-text font-medium outline-none focus:border-primary transition"
                        />
                      </div>
                    ) : (
                      /* Aadhaar OTP Input (Shown after OTP is sent) */
                      <div className="rounded-xl border border-teal/20 bg-teal-soft/30 p-3.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[12px] font-bold text-text">
                            Aadhaar OTP <span className="text-accent">*</span>
                          </label>
                          <button
                            type="button"
                            onClick={handleResetAadhaarOtp}
                            className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                          >
                            Change Details / Resend OTP
                          </button>
                        </div>
                        <input
                          type="text"
                          maxLength={6}
                          autoFocus
                          value={currentShop.aadhaarOtp || ""}
                          onChange={(e) =>
                            updateCurrentShop(
                              "aadhaarOtp",
                              e.target.value.replace(/\D/g, "")
                            )
                          }
                          placeholder="Enter 6-digit Aadhaar OTP"
                          className="mt-2 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-center font-mono text-[16px] font-bold tracking-widest text-text outline-none focus:border-primary transition"
                        />
                        <p className="mt-1.5 text-[11px] text-text-3 text-center">
                          Verification code sent to your Aadhaar-registered mobile.
                        </p>
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>
             {formError && (
              <div className="rounded-xl border border-accent/20 bg-accent-soft p-3.5 text-[13px] font-semibold text-accent">
                {formError}
              </div>
            )}

            {/* Submit / Send OTP Action Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting || currentShop.sendingOtp}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3.5 font-display text-[15px] font-bold text-white shadow-md hover:bg-primary-hover active:scale-[0.99] transition disabled:opacity-50 cursor-pointer"
              >
                {submitting || currentShop.sendingOtp ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>
                      {currentShop.sendingOtp
                        ? "Sending Aadhaar OTP..."
                        : isRetryMode
                          ? "Updating Shop Details..."
                          : "Submitting Shop Details..."}
                    </span>
                  </>
                ) : hasDefaultKyc && !currentShop.useMerchantKyc && !currentShop.otpSent ? (
                  <>
                    <span>Send Aadhaar OTP</span>
                    <svg viewBox="0 0 20 20" className="h-4 w-4 fill-current">
                      <path
                        fillRule="evenodd"
                        d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </>
                ) : (
                  <>
                    <span>
                      {isRetryMode
                        ? "Update & Submit Shop Details"
                        : "Submit Shop Verification"}
                    </span>
                    {shops.length > 1 && (
                      <span className="text-[12px] opacity-85">
                        ({shops.length} Shops)
                      </span>
                    )}
                  </>
                )}
              </button>
            </div>
           
          </form>
        )}
      </div>
    </>
  );
}
