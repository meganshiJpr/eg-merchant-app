import { apish } from "@/lib/net/apish";



export async function UpdateMpin({
    old_mpin ="",
    new_mpin = "",
}) {
    try {
        const data = await apish("updateMpin", {
            old_mpin,
            new_mpin,
        });
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        console.log("Fetch response mpin generated:", parsed);
        return parsed;
    } catch (error) {
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to update MPIN",
        };
    }
}


export async function getOtpForMpinReset({mobile = ""})
{
    try{
        const data = await apish("forgotMpinOtp",{mobile});
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        console.log("Fetch otp response :", parsed);
        return parsed;
    } catch (error) {
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to generate OTP",
        };
    }
}

export async function fetchMpinResetByOtp({
    otp = "",
    new_mpin = "",
    otp_token = "",
    mobile = "",
}) {
    try {
        const data = await apish("forgotMpin", {
            otp,
            new_mpin,
            otp_token,
            mobile,
        }); 
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        console.log("Fetch response mpin reset by otp:", parsed);
        return parsed;
    } catch (error){
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to reset MPIN",
        };
    }
}



export async function fetchBankList(){
    try {
        const data = await apish("/mobile/banking", "banksList", {});
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        console.log("Fetch response bank list:", parsed);
        return parsed;
    } catch (error) {
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to fetch bank list",
        };      
    }
}

export async function postBankDetails({
    ac_holder = "",
    ac_number = "",
    bank_name = "",
    ifsc_code = "",
    account_type="",
    mpin = "",
    is_primary = "",
}) {
    try {
        const data = await apish("/mobile/banking", "addSelfBank", {
            ac_holder,
            ac_number,
            bank_name,
            ifsc_code,
            account_type,
            mpin,
            is_primary,
        });
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        console.log("Fetch bank add details of the response :",parsed);
        return parsed;
    } catch (error) {
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to post bank details",
        };
    }
}

export async function getUpiDetails({
  ac_holder = "",
  vpa = "",
  mpin = "",
  is_primary = "",
}){
  try{
    const data = await apish("/mobile/banking","addSelfUpi",{
      ac_holder,
      vpa,
      mpin,
      is_primary,
    })
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("Fetch response upi details:", parsed);
    return parsed;
  } catch (error) {
    console.error("getUpiDetails error:", error);
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      success: false,
      message: error?.message || "Failed to fetch UPI details",
    };  
  }
}

export async function getUserKyc() {
    try {
        const data = await apish("/mobile/banking", "getUserKyc", {});
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        console.log("getUserKyc response:", parsed);
        return parsed;
    } catch (error) {
        console.error("getUserKyc error:", error);
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to fetch KYC details",
        };
    }
}

export async function generateCaptcha() {
    try {
        const data = await apish("/mobile/banking", "generateCaptcha", {});
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        console.log("generateCaptcha response:", parsed);
        return parsed;
    } catch (error) {
        console.error("generateCaptcha error:", error);
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to generate captcha",
        };
    }
}

export async function sendAadharOtp({ aadhar_no = "", captcha = "", session_id = "",data_source="shop_aadhar" }) {
    try {
        const data = await apish("/mobile/banking", "sendAadharOtp", {
            aadhar_no,
            captcha,
            session_id,  
           data_source:"shop_aadhar"
        });
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        console.log("sendAadharOtp response:", parsed);
        return parsed;
    } catch (error) {
        console.error("sendAadharOtp error:", error);
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to send Aadhaar OTP",
        };
    }
}

export async function verifyAadharOtp({ otp = "", session_id = "" }) {
    try {
        const data = await apish("/mobile/banking", "verifyAadharOtp", {
            otp,
            session_id,
        });
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        console.log("verifyAadharOtp response:", parsed);
        return parsed;
    } catch (error) {
        console.error("verifyAadharOtp error:", error);
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to verify Aadhaar OTP",
        };
    }
}

export async function verifyPan({ pan = "", dob = "" }) {
    try {
        const data = await apish("/mobile/banking", "verifyPan", {
            pan,
            dob,
        });
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        console.log("verifyPan response:", parsed);
        return parsed;
    } catch (error) {
        console.error("verifyPan error:", error);
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to verify PAN card",
        };
    }
}

export async function submitSelfieVerification({ selfie = "", lat = "", long = "", address = ""}) {
    try {
        const data = await apish("/mobile/banking", "submitSelfieVerification", {
            selfie,
            lat: lat,
            long: long,
            address: address,
        });
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        console.log("submitSelfieVerification response:", parsed);
        return parsed;
    } catch (error) {
        console.error("submitSelfieVerification error:", error);
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to submit selfie verification",
        };
    }
}

export async function uploadVideoKyc({ video = "", lat = "", long = "", address = "" }) {
    try {
        const data = await apish("/mobile/banking", "uploadVideoKyc", {
            video,
            lat: lat,
            long: long,
            address: address,
        });
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        console.log("uploadVideoKyc response:", parsed);
        return parsed;
    } catch (error) {
        console.error("uploadVideoKyc error:", error);
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to upload video KYC",
        };
    }
}

export async function videoKycScript() {
  try {
    const data = await apish("/mobile/banking", "videoKycScript");
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("videoKycScript response:", parsed);
    return parsed;
  } catch (error) {
    console.error("videokycScript error:", error);
        if (error?.data && typeof error.data === "object") {
            return error.data;
        }
        return {
            success: false,
            message: error?.message || "Failed to get video KYC Script",
        };
  }
}

export async function getKycTermsAndConditions() {
  try {
    const data = await apish("/merchant", "getKycTermsAndConditions", {});
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("getKycTermsAndConditions API response:", parsed);
    return parsed;
  } catch (error) {
    const response = error?.data;
      if (
      response?.message === "KYC details not found." ||
      error?.message === "KYC details not found."
    ) {
      return {
        success: 0,
        message: "KYC details not found.",
        error_type: "",
      };
    }
    console.error("getKycTermsAndConditions error:", error);
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      success: false,
      message: error?.message || "Failed to fetch KYC terms & conditions",
    };
  }
}

export async function submitKycTermsAndConditions({
  kyc_terms_pdf,
  terms_accepted = true,
  lat = "",
  long = "",
}) {
  try {
    const data = await apish("/mobile/banking", "submitKycTermsAndConditions", {
      kyc_terms_pdf,
      terms_accepted,
      lat:lat,
      long:long,
    });
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("submitKycTermsAndConditions API response:", parsed);
    return parsed;
  } catch (error) {
    console.error("submitKycTermsAndConditions error:", error);
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      success: false,
      message: error?.message || "Failed to submit KYC terms & conditions",
    };
  }
}

export async function submitShopVerification(payload) {
  console.log("========== [SHOP VERIFICATION SUBMITTED PAYLOAD] ==========", payload);
  try {
    const data = await apish( "addMerchantShop", payload);
    return typeof data === "string" ? JSON.parse(data) : data;

  } catch (error) {
    console.error("submitShopVerification error:", error);
    return {
      success: false,
      message: error?.message || "Failed to submit shop verification",
    };
  }
}

export async function isDefaultKyc(params = {}) {
  try {
    const data = await apish("isDefaultKyc", params || {});


    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("Fetch response isDefaultKyc:", parsed);
    return parsed;
  } catch (error) {
    console.error("isDefaultKyc error:", error);
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      success: false,
      isDefaultKyc: false,
      message: error?.message || "Failed to check default KYC",
    };
  }
}


export async function updateMerchantShop(payload) {
  console.log("========== [UPDATE MERCHANT SHOP PAYLOAD] ==========", payload);
  try {
    const data = await apish("updateMerchantShop", payload);
    return typeof data === "string" ? JSON.parse(data) : data;
  } catch (error) {
    console.error("updateMerchantShop error:", error);
    return {
      success: false,
      message: error?.message || "Failed to update shop details",
    };
  }
}

export async function getShopVerification() {
  try {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("eg_shop_verification_data");
      const status = localStorage.getItem("eg_shop_verification_status") || "pending";
      if (stored) {
        return {
          success: true,
          status: status,
          data: JSON.parse(stored),
        };
      }
    }
    return {
      success: true,
      status: "pending",
      data: null,
    };
  } catch (error) {
    console.error("getShopVerification error:", error);
    return {
      success: false,
      status: "pending",
    };
  }
}

export async function getStateDropdown(token = "") {
  try {
    const data = await apish("/merchant", "getStateDropdown");
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("getStateDropdown response:", parsed);
    if (
      parsed?.state_dropwdown ||
      parsed?.data?.state_dropwdown ||
      parsed?.data ||
      parsed?.state_dropdown_data ||
      parsed?.states ||
      (Array.isArray(parsed) && parsed.length > 0)
    ) {
      return parsed;
    }
  } catch (error) {
    console.warn("getStateDropdown network error, checking fallback:", error);
  }

  if (typeof window !== "undefined") {
    try {
      const stored = sessionStorage.getItem("pending_profile_update");
      if (stored) {
        const parsedStored = JSON.parse(stored);
        const states =
          parsedStored.state_dropdown_data ||
          parsedStored.rawResponse?.state_dropdown_data ||
          parsedStored.states ||
          [];
        if (Array.isArray(states) && states.length > 0) {
          return { success: true, data: states };
        }
      }
    } catch {}
  }

  return {
    success: false,
    message: "Failed to fetch states",
  };
}

export async function getCityDropdownByStateId({ state_id = ""}) {
  try {
    const data = await apish("/merchant", "getcityDropdownByStateId", {
      state_id,
    });
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("getcityDropdownByStateId response:", parsed);
    return parsed;
  } catch (error) {
    console.error("getcityDropdownByStateId error:", error);
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      success: false,
      message: error?.message || "Failed to fetch cities",
    };
  }
}

export async function getMerchantShops() {
  try {
    const data = await apish( "getMerchantShops");
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("getMerchantShops response:", parsed);
    return parsed;
  } catch (error) {
    console.error("getMerchantShops error:", error);
    return {
      success: false,
      message: error?.message || "Failed to fetch merchant shops",
    };
  }
}

export async function getMerchantDetails() {
  try {
    const data = await apish("getMerchantDetails");
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("getMerchantDetails response:", parsed);
    return parsed;
  } catch (error) {
    console.error("getMerchantDetails error:", error);
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      success: false,
      message: error?.message || "Failed to fetch merchant details",
    };
  }
}

export async function submitShopImageVerification({ shop_image, photo, shop_id = "" }) {
  try {
    const fileToSend = shop_image || photo;
    console.log("[API] submitMerchantShopImage request:", {
      shop_id: String(shop_id),
      fileName: fileToSend?.name,
      fileSize: fileToSend?.size,
    });

    const data = await apish("/mobile/banking", "submitMerchantShopImage", {
      shop_image: fileToSend,
      shop_id: String(shop_id),
    });
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("submitMerchantShopImage response:", parsed);

    if (typeof window !== "undefined" && shop_id) {
      if (parsed?.status || parsed?.success) {
        localStorage.setItem(`eg_shop_image_status_${shop_id}`, "Processing");
      }
    }

    return parsed;
  } catch (error) {
    console.error("submitMerchantShopImage error:", error);
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      success: false,
      message: error?.message || "Failed to submit shop image",
    };
  }
}

export async function submitShopVideoVerification({ shop_video, video, shop_id = "" }) {
  try {
    const fileToSend = shop_video || video;
    console.log("[API] submitMerchantShopVideo request:", {
      shop_id: String(shop_id),
      fileName: fileToSend?.name,
      fileSize: fileToSend?.size,
    });

    const data = await apish("/mobile/banking", "submitMerchantShopVideo", {
      shop_video: fileToSend,
      shop_id: String(shop_id),
    });
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("submitMerchantShopVideo response:", parsed);

    if (typeof window !== "undefined" && shop_id) {
      if (parsed?.status || parsed?.success) {
        localStorage.setItem(`eg_shop_video_status_${shop_id}`, "Processing");
      }
    }

    return parsed;
  } catch (error) {
    console.error("submitMerchantShopVideo error:", error);
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      success: false,
      message: error?.message || "Failed to submit shop video",
    };
  }
}

export async function FetchComplaintRegister({transaction_id,complaint_description}){
  try {
    const data = await apish("bbps_complaint_register",{transaction_id,complaint_description});
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("Fetch response complaint register:", parsed);
    return parsed;
  } catch (error) {
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      success: false,
      message: error?.message || "Failed to fetch complaint register",
    };
  }
}

export async function FetchComplaintTrack({transaction_id}){
  try {
    const data = await apish("bbps_complaint_track",{transaction_id});
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    console.log("Fetch response complaint track:", parsed);
    return parsed;
  } catch (error) {
    if (error?.data && typeof error.data === "object") {
      return error.data;
    }
    return {
      success: false,
      message: error?.message || "Failed to fetch complaint track",
    };
  }
}

