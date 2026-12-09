
const RD_URL = "http://127.0.0.1:11100";

function parseXml(xml) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, "application/xml");

  if (doc.querySelector("parsererror")) {
    throw new Error("Invalid XML received from Mantra RD Service.");
  }
  return doc;
}

export async function captureMantraPID({ mode = "ekyc", fCount, fType, otp = "" } = {}) {
  if (typeof window === "undefined" || !window.DOMParser) {
    throw new Error(
      "Fingerprint capture is available only in the browser."
    );
  }

  // Default to fCount="2" and fType="2" for 2FA, services, and eKYC
  const resolvedFCount = fCount ?? "2";
  const resolvedFType = fType ?? "2";
  const cleanOtp = mode === "customer" && otp ? String(otp).trim() : "";

  let pidOptions;
  // CASE 1: 2FA Authentication & Services (Balance Enquiry, Cash Withdrawal, etc.)
  // Format provided by aggregator: fCount="2", fType="2", NO wadh (otp injected only for customer biometric when required)
  if (mode === "2fa" || mode === "customer" || mode === "service") {
    const otpAttr = cleanOtp ? `otp="${cleanOtp}" wadh="" ` : "";
    pidOptions =
      '<?xml version="1.0"?>' +
      '<PidOptions ver="1.0">' +
      `<Opts env="P" fCount="${resolvedFCount}" fType="${resolvedFType}" iCount="0" format="0" ` +
      `pidVer="2.0" timeout="15000" ${otpAttr}` +
      'posh="UNKNOWN"/>' +
      '</PidOptions>';
  } 
  // CASE 2: Existing Onboarding Biometric eKYC (with wadh)
  else {
    pidOptions =
'<?xml version="1.0"?>' +
    '<PidOptions ver="1.0">' +
    '<Opts env="P" fCount="2" fType="2" iCount="0" format="0" ' +
    'pidVer="2.0" timeout="15000" ' +
    'wadh="E0jzJ/P8UopUHAieZn8CKqS4WPMi5ZSYXgfnlfkWjrc=" ' +
    'posh="UNKNOWN"/>' +
    '</PidOptions>';
  }



  let response;
  try {
    response = await fetch(`${RD_URL}/rd/capture`, {
      method: "CAPTURE",
      headers: {
        "Content-Type": "text/xml; charset=utf-8",
      },
      body: pidOptions,
    });
  } catch (error) {
    throw new Error(
      "Mantra RD Service is not connected. " +
      "Device, RD Service and browser permissions are required."
    );
  }

  const xml = await response.text();
  if (!response.ok) {
    throw new Error(`RD Service HTTP error: ${response.status}`);
  }

  const doc = parseXml(xml);
  const resp = doc.querySelector("PidData Resp");

  if (!resp) {
    throw new Error("RD response pid data not found..");
  }

  const errCode = resp.getAttribute("errCode");
  const errInfo = resp.getAttribute("errInfo");

  if (errCode !== "0") {
    throw new Error(
      errInfo || `Fingerprint capture failed. Error: ${errCode}`
    );
  }
  return {
    success: true,
    pidXml: xml,
  };
}


function extractAttr(tagStr, attrName) {
  if (!tagStr) return "";
  const m = tagStr.match(new RegExp(attrName + '\\s*=\\s*["\']([^"\']*)["\']', "i"));
  return m ? m[1] : "";
}

export function convertPidXmlToCaptureResponse(xmlStr) {
  if (typeof xmlStr === "object" && xmlStr !== null && !xmlStr.nodeType) {
    return xmlStr;
  }
  if (!xmlStr || typeof xmlStr !== "string") {
    return {};
  }

  // 1. Try DOMParser if available in browser
  if (typeof window !== "undefined" && window.DOMParser) {
    try {
      const doc = parseXml(xmlStr);
      const getEl = (tagName) =>
        doc.getElementsByTagName(tagName)[0] ||
        doc.getElementsByTagName(tagName.toLowerCase())[0] ||
        doc.getElementsByTagName(tagName.toUpperCase())[0];

      const resp = getEl("Resp");
      const device = getEl("DeviceInfo");
      const skey = getEl("Skey");
      const hmac = getEl("Hmac");
      const data = getEl("Data");

      if (resp && device && skey && hmac && data) {
        const paramElements = [
          ...Array.from(doc.getElementsByTagName("Param")),
          ...Array.from(doc.getElementsByTagName("param")),
        ];

        const seenParams = new Set();
        const additionalInfo = [];
        for (const param of paramElements) {
          const name = param.getAttribute("name") || "";
          const value = param.getAttribute("value") || "";
          if (name && !seenParams.has(name)) {
            seenParams.add(name);
            additionalInfo.push({ name, value });
          }
        }

        const getAttr = (el, attr) => el?.getAttribute(attr) || "";

        return {
          errCode: getAttr(resp, "errCode") || "0",
          errInfo: getAttr(resp, "errInfo") || "",
          fCount: getAttr(resp, "fCount") || "1",
          fType: getAttr(resp, "fType") || "0",
          iCount: getAttr(resp, "iCount") || "0",
          pCount: getAttr(resp, "pCount") || "0",
          pType: getAttr(resp, "pType") || "0",
          nmPoints: getAttr(resp, "nmPoints") || "0",
          qScore: getAttr(resp, "qScore") || "0",
          dpID: getAttr(device, "dpId"),
          rdsID: getAttr(device, "rdsId"),
          rdsVer: getAttr(device, "rdsVer"),
          dc: getAttr(device, "dc"),
          mi: getAttr(device, "mi"),
          mc: getAttr(device, "mc"),
          ci: getAttr(skey, "ci"),
          sessionKey: (skey.textContent || "").trim(),
          hmac: (hmac.textContent || "").trim(),
          PidDatatype: getAttr(data, "type") || "X",
          Piddata: (data.textContent || "").trim(),
          // additional_info: additionalInfo,
        };
      }
    } catch (e) {
      // Fallback to regex parser below
    }
  }

  // 2. Reliable Regex Parser (works unconditionally across all platforms & drivers)
  const respMatch = xmlStr.match(/<Resp\b([^>]*)\/?>/i);
  const respTag = respMatch ? respMatch[1] : "";

  const devMatch = xmlStr.match(/<DeviceInfo\b([^>]*)\/?>/i) || xmlStr.match(/<DeviceInfo\b([^>]*)>/i);
  const devTag = devMatch ? devMatch[1] : "";

  const skeyMatch = xmlStr.match(/<Skey\b([^>]*)>([\s\S]*?)<\/Skey>/i);
  const skeyTag = skeyMatch ? skeyMatch[1] : "";
  const sessionKey = skeyMatch ? skeyMatch[2].trim() : "";

  const hmacMatch = xmlStr.match(/<Hmac\b[^>]*>([\s\S]*?)<\/Hmac>/i);
  const hmac = hmacMatch ? hmacMatch[1].trim() : "";

  const dataMatch = xmlStr.match(/<Data\b([^>]*)>([\s\S]*?)<\/Data>/i);
  const dataTag = dataMatch ? dataMatch[1] : "";
  const data = dataMatch ? dataMatch[2].trim() : "";

  const additionalInfo = [];
  const paramRegex = /<Param\b([^>]*)\/?>/gi;
  let pm;
  const seen = new Set();
  while ((pm = paramRegex.exec(xmlStr)) !== null) {
    const name = extractAttr(pm[1], "name");
    const value = extractAttr(pm[1], "value");
    if (name && !seen.has(name)) {
      seen.add(name);
      additionalInfo.push({ name, value });
    }
  }

  return {
    errCode: extractAttr(respTag, "errCode") || "0",
    errInfo: extractAttr(respTag, "errInfo") || "",
    fCount: extractAttr(respTag, "fCount") || "1",
    fType: extractAttr(respTag, "fType") || "0",
    iCount: extractAttr(respTag, "iCount") || "0",
    pCount: extractAttr(respTag, "pCount") || "0",
    pType: extractAttr(respTag, "pType") || "0",
    nmPoints: extractAttr(respTag, "nmPoints") || "0",
    qScore: extractAttr(respTag, "qScore") || "0",
    dpID: extractAttr(devTag, "dpId"),
    rdsID: extractAttr(devTag, "rdsId"),
    rdsVer: extractAttr(devTag, "rdsVer"),
    dc: extractAttr(devTag, "dc"),
    mi: extractAttr(devTag, "mi"),
    mc: extractAttr(devTag, "mc"),
    ci: extractAttr(skeyTag, "ci"),
    sessionKey,
    hmac,
    PidDatatype: extractAttr(dataTag, "type") || "X",
    Piddata: data,
    // additional_info: additionalInfo,
  };
}


export function extractDeviceSerialNo(captureData) {
  if (!captureData) return "";

  // 1. If captureData is a string (raw XML or JSON string)
  if (typeof captureData === "string") {
    // Regex for: <Param name="srno" value="10729613" /> or with attributes in any order
    const xmlMatch =
      captureData.match(/<Param\b[^>]*\bname=["']srno["'][^>]*\bvalue=["']([^"']+)["']/i) ||
      captureData.match(/<Param\b[^>]*\bvalue=["']([^"']+)["'][^>]*\bname=["']srno["']/i) ||
      captureData.match(/name=["']srno["']\s+value=["']([^"']+)["']/i);

    if (xmlMatch && xmlMatch[1]) {
      return xmlMatch[1].trim();
    }

    try {
      const parsed = JSON.parse(captureData);
      return extractDeviceSerialNo(parsed);
    } catch {
      // not JSON
    }
  }

  // 2. If captureData is an object (converted JSON from convertPidXmlToCaptureResponse)
  if (typeof captureData === "object" && captureData !== null) {
    if (Array.isArray(captureData.additional_info)) {
      const found = captureData.additional_info.find(
        (p) => String(p?.name || "").toLowerCase() === "srno"
      );
      if (found?.value) {
        return String(found.value).trim();
      }
    }

    // Direct object keys fallback
    if (captureData.srno) return String(captureData.srno).trim();
    if (captureData.device_sr_no) return String(captureData.device_sr_no).trim();
    if (captureData.serialNo) return String(captureData.serialNo).trim();
  }

  return "";
}