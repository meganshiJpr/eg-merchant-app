"use client";

import { useState, useEffect, useRef } from "react";
import { submitShopImageVerification } from "@/features/profile/api";

export function ShopImageKycModal({ isOpen, onClose, onSuccess, shop = null }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [facingMode, setFacingMode] = useState("environment"); // default back camera for shop
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [step, setStep] = useState("guide"); // "guide" | "camera"
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Location States
  const [shopLocation, setShopLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const fetchUserLocation = () => {
    return new Promise((resolve, reject) => {
      if (typeof window === "undefined" || !navigator?.geolocation) {
        const msg = "Location is not supported by your browser.";
        setLocationError(msg);
        reject(new Error(msg));
        return;
      }

      setLocationLoading(true);
      setLocationError("");

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude, accuracy } = position.coords;

          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 8000);

            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
              { signal: controller.signal }
            );
            clearTimeout(timeoutId);

            let address = "Address unavailable";
            let cityState = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

            if (response.ok) {
              const data = await response.json();
              address = data.display_name || address;
              const addrObj = data.address || {};
              const city =
                addrObj.city ||
                addrObj.town ||
                addrObj.village ||
                addrObj.suburb ||
                "";
              const state = addrObj.state || "";
              const country = addrObj.country || "";
              const parts = [city, state, country].filter(Boolean);
              if (parts.length > 0) cityState = parts.join(", ");
            }

            const locData = {
              latitude,
              longitude,
              accuracy,
              address,
              cityState,
            };

            setShopLocation(locData);
            setLocationError("");
            resolve(locData);
          } catch (err) {
            console.error("Reverse geocoding error:", err);
            const fallbackLoc = {
              latitude,
              longitude,
              accuracy,
              address: `Lat: ${latitude.toFixed(6)}, Long: ${longitude.toFixed(6)}`,
              cityState: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            };
            setShopLocation(fallbackLoc);
            setLocationError("");
            resolve(fallbackLoc);
          } finally {
            setLocationLoading(false);
          }
        },
        (err) => {
          setLocationLoading(false);
          const msg =
            err.code === 1
              ? "Please allow location access to capture shop photo."
              : "Unable to fetch location. Please check GPS settings.";
          setLocationError(msg);
          reject(new Error(msg));
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  };

  
const startCamera = async (mode = facingMode) => {
  try {
    setErrorMsg("");
    stopCameraStream();

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: mode },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });

    streamRef.current = stream;

    // Wait until the video element is available
    const attachStream = () => {
      const video = videoRef.current;

      if (!video) {
        // Video element has not mounted yet
        requestAnimationFrame(attachStream);
        return;
      }

      video.srcObject = stream;

      video.onloadedmetadata = () => {
        video.play().catch((err) => {
          console.error("Camera play error:", err);
          setErrorMsg("Unable to start camera preview. Please try again.");
        });
      };

      // Handle cases where metadata is already available
      if (video.readyState >= 1) {
        video.play().catch((err) => {
          console.error("Camera play error:", err);
        });
      }
    };

    attachStream();

    setCapturedPhoto(null);
    setPhotoPreview(null);
  } catch (err) {
    console.error("Camera access error:", err);

    stopCameraStream();

    if (
      err.name === "NotFoundError" ||
      err.name === "DevicesNotFoundError"
    ) {
      setErrorMsg("No camera found on your device.");
    } else if (
      err.name === "NotReadableError" ||
      err.name === "TrackStartError"
    ) {
      setErrorMsg("Camera is already in use by another app.");
    } else {
      setErrorMsg(
        "Unable to start camera. Please check camera permission and try again."
      );
    }
  }
};


  const toggleFacingMode = () => {
    const nextMode = facingMode === "environment" ? "user" : "environment";
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  const handleProceedToCapture = () => {
    setStep("camera");
    startCamera("environment");
    fetchUserLocation().catch(() => {});
  };

  const handleBackToGuide = () => {
    stopCameraStream();
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setCapturedPhoto(null);
    setPhotoPreview(null);
    setErrorMsg("");
    setStep("guide");
  };

  const handleClose = () => {
    stopCameraStream();
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setCapturedPhoto(null);
    setPhotoPreview(null);
    setErrorMsg("");
    setStep("guide");
    onClose();
  };

  useEffect(() => {
    if (isOpen) {
      setStep("guide");
      setCapturedPhoto(null);
      setPhotoPreview(null);
      setErrorMsg("");
    } else {
      stopCameraStream();
      setStep("guide");
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
      setCapturedPhoto(null);
      setPhotoPreview(null);
      setErrorMsg("");
    }
    return () => {
      stopCameraStream();
    };
  }, [isOpen]);

  
const handleCapturePhoto = async () => {
  const video = videoRef.current;

  if (!video || video.readyState < 2 || !video.videoWidth) {
    setErrorMsg("Camera is not ready. Please try again.");
    return;
  }

  if (!shopLocation) {
    setErrorMsg("GPS location is required. Please wait for location.");
    return;
  }

  try {
    const previewContainer = video.parentElement;

    if (!previewContainer) {
      setErrorMsg("Unable to determine camera preview size.");
      return;
    }

    // Match the visible camera preview (object-cover)
    const containerWidth = previewContainer.clientWidth;
    const containerHeight = previewContainer.clientHeight;
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;

    if (!containerWidth || !containerHeight) {
      setErrorMsg("Camera preview size is unavailable.");
      return;
    }

    const containerRatio = containerWidth / containerHeight;
    const videoRatio = videoWidth / videoHeight;

    let sourceX = 0;
    let sourceY = 0;
    let sourceWidth = videoWidth;
    let sourceHeight = videoHeight;

    if (videoRatio > containerRatio) {
      sourceWidth = videoHeight * containerRatio;
      sourceX = (videoWidth - sourceWidth) / 2;
    } else {
      sourceHeight = videoWidth / containerRatio;
      sourceY = (videoHeight - sourceHeight) / 2;
    }

    // 2x resolution for a sharper stamped image
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(containerWidth * 2);
    canvas.height = Math.round(containerHeight * 2);

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      setErrorMsg("Unable to capture photo.");
      return;
    }

    ctx.drawImage(
      video,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const width = canvas.width;
    const height = canvas.height;

    // Same bottom-right positioning as SelfieKycModal
    const cardWidth = width * 0.62;
    const marginRight = width * 0.025;
    const marginBottom = height * 0.025;
    const cardX = width - cardWidth - marginRight;

    // Responsive typography
    const titleFontSize = Math.max(18, width * 0.028);
    const bodyFontSize = Math.max(13, width * 0.018);
    const footerFontSize = Math.max(11, width * 0.015);
    const cardPadding = Math.max(14, width * 0.018);
    const lineHeight = bodyFontSize * 1.4;
    const textWidth = cardWidth - cardPadding * 2;

    const wrapText = (text, maxWidth) => {
      const words = String(text || "").trim().split(/\s+/);
      const lines = [];
      let currentLine = "";

      for (const word of words) {
        const testLine = currentLine
          ? `${currentLine} ${word}`
          : word;

        if (
          ctx.measureText(testLine).width > maxWidth &&
          currentLine
        ) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }

      if (currentLine) lines.push(currentLine);
      return lines;
    };

    ctx.font = `${bodyFontSize}px Arial, sans-serif`;

    const addressLines = wrapText(
      shopLocation.address,
      textWidth
    );

    const latLongAccLine =
      `Lat ${shopLocation.latitude.toFixed(6)}, ` +
      `Long ${shopLocation.longitude.toFixed(6)} | ` +
      `Acc: ${Math.round(shopLocation.accuracy || 0)}m`;

    const nowStr = new Date().toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    const middleLines = [
      ...addressLines,
      latLongAccLine,
    ];

    const titleHeight = titleFontSize * 1.25;
    const footerHeight = footerFontSize * 1.4;

    const cardHeight =
      cardPadding * 2 +
      titleHeight +
      middleLines.length * lineHeight +
      footerHeight;

    const cardY = height - cardHeight - marginBottom;
    const radius = Math.max(10, width * 0.015);

    // Rounded GPS card background
    ctx.beginPath();
    ctx.moveTo(cardX + radius, cardY);
    ctx.lineTo(cardX + cardWidth - radius, cardY);
    ctx.quadraticCurveTo(
      cardX + cardWidth,
      cardY,
      cardX + cardWidth,
      cardY + radius
    );
    ctx.lineTo(
      cardX + cardWidth,
      cardY + cardHeight - radius
    );
    ctx.quadraticCurveTo(
      cardX + cardWidth,
      cardY + cardHeight,
      cardX + cardWidth - radius,
      cardY + cardHeight
    );
    ctx.lineTo(cardX + radius, cardY + cardHeight);
    ctx.quadraticCurveTo(
      cardX,
      cardY + cardHeight,
      cardX,
      cardY + cardHeight - radius
    );
    ctx.lineTo(cardX, cardY + radius);
    ctx.quadraticCurveTo(
      cardX,
      cardY,
      cardX + radius,
      cardY
    );
    ctx.closePath();

    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fill();

    // Stamp text
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    const textLeftX = cardX + cardPadding;
    let currentY = cardY + cardPadding;

    ctx.font = `600 ${titleFontSize}px Arial, sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(
      shopLocation.cityState || "Location Stamped",
      textLeftX,
      currentY,
      textWidth
    );

    currentY += titleHeight;

    ctx.font = `${bodyFontSize}px Arial, sans-serif`;
    ctx.fillStyle = "#e5e7eb";

    middleLines.forEach((line) => {
      ctx.fillText(line, textLeftX, currentY, textWidth);
      currentY += lineHeight;
    });

    currentY += Math.max(4, width * 0.004);

    // Same footer layout as SelfieKycModal
    ctx.font = `${footerFontSize}px Arial, sans-serif`;
    ctx.fillStyle = "#a3a3a3";
    ctx.textAlign = "left";
    ctx.fillText(
      nowStr,
      textLeftX,
      currentY,
      textWidth * 0.55
    );

    ctx.textAlign = "right";
    ctx.fillText(
      "EG Merchant Camera",
      cardX + cardWidth - cardPadding,
      currentY,
      textWidth * 0.4
    );

    const blob = await new Promise((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", 0.9);
    });

    if (!blob) {
      setErrorMsg("Failed to generate stamped shop image.");
      return;
    }

    const photoFile = new File(
      [blob],
      `shop_photo_${Date.now()}.jpg`,
      { type: "image/jpeg" }
    );

    const previewUrl = URL.createObjectURL(photoFile);

    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }

    setCapturedPhoto(photoFile);
    setPhotoPreview(previewUrl);
    setErrorMsg("");
    stopCameraStream();
  } catch (error) {
    console.error("Shop photo capture error:", error);
    setErrorMsg("Unable to capture photo. Please try again.");
  }
};


  const handleSubmit = async () => {
    if (!capturedPhoto) {
      setErrorMsg("Please capture a shop photo first.");
      return;
    }

    setErrorMsg("");
    setSubmitting(true);
    try {

      const shopIdVal = shop?.shop_id || shop?.id ? String(shop.shop_id || shop.id) : "";
      const res = await submitShopImageVerification({
        shop_image: capturedPhoto,
        shop_id: shopIdVal,
      });

      if (res?.success === 1 || res?.status === true) {
        onSuccess();
        onClose();
      } else {
        setErrorMsg(res?.message || "Shop photo submission failed. Please try again.");
      }
    } catch (err) {
      setErrorMsg(err?.message || "Shop photo submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-lg rounded-3xl bg-surface p-5 sm:p-6 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-[17px] font-bold text-text">
              {step === "guide" ? "Shop Image Guidelines" : "Shop Image Verification"}
              {shop?.shop_name && (
                <span className="text-primary font-bold text-sm block sm:inline sm:ml-2">
                  • {shop.shop_name}
                </span>
              )}
            </h3>
          </div>
          <button
            onClick={handleClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2 text-text-3 hover:text-text cursor-pointer transition"
          >
            ✕
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-xl bg-accent-soft p-3 text-[12px] font-semibold text-accent">
            ⚠️ {errorMsg}
          </div>
        )}

        {step === "guide" ? (
          <div className="mt-4">
            <div className="rounded-2xl border border-teal/20 bg-teal-soft/20 p-4">
              <h4 className="font-display text-[13.5px] font-bold text-text flex items-center gap-2">
                <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-teal text-white text-[12px]">
                  ✓
                </span>
                Please follow these instructions before capturing your shop image:
              </h4>

              <div className="mt-3.5 space-y-2.5">
                <div className="flex items-start gap-2.5 text-[12.5px] text-text-2 leading-relaxed">
                  <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-teal-soft text-teal font-bold text-[11px] mt-0.5">
                    1
                  </span>
                  <span>Capture a clear, recent photo of your shop’s entrance and signboard.</span>
                </div>
                <div className="flex items-start gap-2.5 text-[12.5px] text-text-2 leading-relaxed">
                  <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-teal-soft text-teal font-bold text-[11px] mt-0.5">
                    2
                  </span>
                  <span>Ensure the shop name and business location are clearly visible.</span>
                </div>
                <div className="flex items-start gap-2.5 text-[12.5px] text-text-2 leading-relaxed">
                  <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-teal-soft text-teal font-bold text-[11px] mt-0.5">
                    3
                  </span>
                  <span>Take the photo in good lighting and avoid blurry or dark images.</span>
                </div>
                <div className="flex items-start gap-2.5 text-[12.5px] text-text-2 leading-relaxed">
                  <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-teal-soft text-teal font-bold text-[11px] mt-0.5">
                    4
                  </span>
                  <span>Make sure the image shows your actual shop and is not edited or taken from a gallery.</span>
                </div>
              </div>
            </div>

            {/* Important Notice */}
            <div className="mt-3.5 rounded-xl border border-amber-300/80 bg-amber-500/10 p-3 text-[12px] text-amber-900 dark:text-amber-200">
              <p className="font-semibold leading-relaxed">
                ⚠️ <strong className="font-bold">Important:</strong> Please grant camera permission and location permission ensure your shop is ready before you start.
              </p>
            </div>

            {/* Action button to proceed to camera */}
            <div className="mt-5">
              <button
                type="button"
                onClick={handleProceedToCapture}
                className="w-full rounded-xl bg-teal py-3.5 font-display text-[14px] font-bold text-white shadow-md hover:opacity-95 active:scale-[0.99] transition cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Proceed to Capture Image</span>
                <span>→</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3">
            <div className="flex items-center justify-between text-[12px]">
              <p className="text-[12.5px] text-text-2">
                Capture a clear photo of your shop front showing name board & entrance with live GPS stamping.
              </p>
              <button
                type="button"
                onClick={handleBackToGuide}
                className="shrink-0 text-[11.5px] font-bold text-teal hover:underline cursor-pointer ml-2"
              >
                ‹ Guidelines
              </button>
            </div>

            <div className="mt-3 flex flex-col items-center gap-3">
              {/* Camera Frame */}
              <div className="relative h-80 w-full overflow-hidden rounded-2xl border-2 border-border bg-black">
                {capturedPhoto ? (
                  <img
                    src={photoPreview}
                    alt="Shop photo preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full object-cover"
                    />

                    {/* Camera Flip Button */}
                    <button
                      type="button"
                      onClick={toggleFacingMode}
                      className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-xs hover:bg-black/80 transition cursor-pointer"
                    >
                      <span>{facingMode === "environment" ? "Back Cam" : "Front Cam"}</span>
                    </button>
                  </>
                )}
              </div>

              {/* Location status badge */}
              {!capturedPhoto && (
                <div className="w-full">
                  {locationLoading && (
                    <div className="flex items-center justify-center gap-2 rounded-xl bg-surface-2 p-2 text-[12px] font-semibold text-text-2">
                      <span className="h-3 w-3 rounded-full bg-primary animate-ping" />
                      Fetching GPS location & address...
                    </div>
                  )}

                  {shopLocation && !locationLoading && (
                    <div className="flex items-center justify-between rounded-xl bg-teal-soft/60 px-3 py-2 text-[11.5px] font-semibold text-teal">
                      <div className="w-3/4 truncate">📍 {shopLocation.address}</div>
                      <div className="text-[10px] font-bold uppercase bg-teal/10 px-1.5 py-0.5 rounded shrink-0">
                        GPS Ready
                      </div>
                    </div>
                  )}

                  {locationError && !locationLoading && (
                    <div className="flex items-center justify-between rounded-xl bg-accent-soft px-3 py-2 text-[11.5px] font-semibold text-accent">
                      <span>⚠️ {locationError}</span>
                      <button
                        onClick={() => fetchUserLocation().catch(() => {})}
                        className="text-[11px] underline font-bold hover:opacity-80 cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              {!capturedPhoto ? (
                <div className="flex w-full gap-2">
                  <button
                    disabled={locationLoading || !shopLocation}
                    onClick={handleCapturePhoto}
                    className="flex-1 rounded-xl bg-teal py-3 font-display text-[14px] font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
                  >
                    Capture Photo
                  </button>
                </div>
              ) : (
                <div className="flex w-full gap-2">
                  <button
                    onClick={() => {
                      setErrorMsg("");
                      setCapturedPhoto(null);
                      setPhotoPreview(null);
                      startCamera(facingMode);
                    }}
                    className="flex-1 rounded-xl border border-border bg-surface-2 py-3 font-display text-[14px] font-bold text-text hover:bg-surface transition cursor-pointer"
                  >
                    ↻ Retake Photo
                  </button>
                  <button
                    disabled={submitting}
                    onClick={handleSubmit}
                    className="flex-1 rounded-xl bg-primary py-3 font-display text-[14px] font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
                  >
                    {submitting ? "Uploading..." : "Submit Shop Photo"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
