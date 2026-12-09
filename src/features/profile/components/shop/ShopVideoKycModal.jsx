"use client";

import { useState, useEffect, useRef } from "react";
import { submitShopVideoVerification } from "@/features/profile/api";

const MIN_SECONDS = 10;
const MAX_SECONDS = 15;

export function ShopVideoKycModal({ isOpen, onClose, onSuccess, shop = null }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const recordingIntervalRef = useRef(null);
  const animFrameRef = useRef(null);

  const [facingMode, setFacingMode] = useState("environment");
  const [recordedVideo, setRecordedVideo] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [videoPoster, setVideoPoster] = useState(null);
  const [step, setStep] = useState("guide"); // "guide" | "camera"
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Location States
  const [videoLocation, setVideoLocation] = useState(null);
  const videoLocationRef = useRef(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");

  const stopCameraStream = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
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

            videoLocationRef.current = locData;
            setVideoLocation(locData);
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
            videoLocationRef.current = fallbackLoc;
            setVideoLocation(fallbackLoc);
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
              ? "Please allow location access to record shop video."
              : "Unable to fetch location. Please check GPS settings.";
          setLocationError(msg);
          reject(new Error(msg));
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  };

  const startCamera = async (mode = facingMode) => {
    setErrorMsg("");
    setRecordedVideo(null);
    if (videoPreview) {
      URL.revokeObjectURL(videoPreview);
      setVideoPreview(null);
    }
    setVideoPoster(null);
    setRecordingSeconds(0);
    stopCameraStream();

    try {
      const constraints = {
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: true,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      const attachStreamAndCanvas = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (!video || !canvas) {
          requestAnimationFrame(attachStreamAndCanvas);
          return;
        }

        video.srcObject = stream;
        video.muted = true;
        video.playsInline = true;

        const startCanvasLoop = async () => {
          try {
            await video.play();

            if (animFrameRef.current) {
              cancelAnimationFrame(animFrameRef.current);
            }

            animFrameRef.current = requestAnimationFrame(drawCanvasFrame);
          } catch (err) {
            console.error("Camera preview error:", err);
            setErrorMsg("Unable to start camera preview.");
          }
        };

        video.onloadedmetadata = startCanvasLoop;
        if (video.readyState >= 1) {
          startCanvasLoop();
        }
      };

      attachStreamAndCanvas();
    } catch (err) {
      console.error("Camera access error:", err);
      let userMsg = "Camera/microphone access denied. Please allow permissions.";
      if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        userMsg = "No camera or microphone found on your device.";
      } else if (
        err.name === "NotReadableError" ||
        err.name === "TrackStartError"
      ) {
        userMsg = "Camera is already in use by another application.";
      }
      setErrorMsg(userMsg);
    }
  };

  const toggleFacingMode = () => {
    const nextMode = facingMode === "environment" ? "user" : "environment";
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  const handleProceedToRecording = () => {
    setStep("camera");
    startCamera("environment");
    fetchUserLocation().catch(() => {});
  };

  const handleBackToGuide = () => {
    stopCameraStream();
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {}
    }
    chunksRef.current = [];
    if (videoPreview) {
      URL.revokeObjectURL(videoPreview);
    }
    setRecordedVideo(null);
    setVideoPreview(null);
    setVideoPoster(null);
    setIsRecording(false);
    setRecordingSeconds(0);
    setErrorMsg("");
    setStep("guide");
  };

  const handleClose = () => {
    stopCameraStream();
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {}
    }
    chunksRef.current = [];
    if (videoPreview) {
      URL.revokeObjectURL(videoPreview);
    }
    setRecordedVideo(null);
    setVideoPreview(null);
    setVideoPoster(null);
    setIsRecording(false);
    setRecordingSeconds(0);
    setErrorMsg("");
    setStep("guide");
    onClose();
  };

  useEffect(() => {
    if (isOpen) {
      setStep("guide");
      setRecordedVideo(null);
      setVideoPreview(null);
      setVideoPoster(null);
      setIsRecording(false);
      setRecordingSeconds(0);
      setErrorMsg("");
    } else {
      stopCameraStream();
      setStep("guide");
      if (videoPreview) {
        URL.revokeObjectURL(videoPreview);
      }
      setRecordedVideo(null);
      setVideoPreview(null);
      setVideoPoster(null);
      setIsRecording(false);
      setRecordingSeconds(0);
      setErrorMsg("");
    }
    return () => {
      stopCameraStream();
      if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
    };
  }, [isOpen]);


const drawCanvasFrame = () => {
  const video = videoRef.current;
  const canvas = canvasRef.current;

  if (
    !video ||
    !canvas ||
    video.readyState < 2 ||
    !video.videoWidth ||
    !video.videoHeight
  ) {
    animFrameRef.current = requestAnimationFrame(drawCanvasFrame);
    return;
  }

  // Match the visible camera frame dimensions
  const frame = canvas.parentElement;
  if (!frame?.clientWidth || !frame?.clientHeight) {
    animFrameRef.current = requestAnimationFrame(drawCanvasFrame);
    return;
  }

  const previewWidth = frame.clientWidth;
  const previewHeight = frame.clientHeight;

  // Keep canvas resolution higher than the displayed preview
  const targetWidth = Math.round(previewWidth * 2);
  const targetHeight = Math.round(previewHeight * 2);

  if (
    canvas.width !== targetWidth ||
    canvas.height !== targetHeight
  ) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }

  const ctx = canvas.getContext("2d");

  if (!ctx) {
    animFrameRef.current = requestAnimationFrame(drawCanvasFrame);
    return;
  }

  // Match object-cover crop exactly
  const videoWidth = video.videoWidth;
  const videoHeight = video.videoHeight;
  const containerRatio = previewWidth / previewHeight;
  const videoRatio = videoWidth / videoHeight;

  let sx = 0;
  let sy = 0;
  let sw = videoWidth;
  let sh = videoHeight;

  if (videoRatio > containerRatio) {
    sw = videoHeight * containerRatio;
    sx = (videoWidth - sw) / 2;
  } else {
    sh = videoWidth / containerRatio;
    sy = (videoHeight - sh) / 2;
  }

  ctx.drawImage(
    video,
    sx, sy, sw, sh,
    0, 0, canvas.width, canvas.height
  );

  const loc = videoLocationRef.current;

  if (loc) {
    const width = canvas.width;
    const height = canvas.height;

    const cardWidth = width * 0.62;
    const padding = Math.max(12, width * 0.016);
    const margin = width * 0.025;
    const cardX = width - cardWidth - margin;
    const textWidth = cardWidth - padding * 2;

    const titleSize = Math.max(16, width * 0.026);
    const bodySize = Math.max(12, width * 0.016);
    const footerSize = Math.max(10, width * 0.014);
    const lineHeight = bodySize * 1.4;

    const wrapText = (text, maxWidth) => {
      const words = String(text || "").split(/\s+/);
      const lines = [];
      let line = "";

      for (const word of words) {
        const next = line ? `${line} ${word}` : word;

        if (ctx.measureText(next).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = next;
        }
      }

      if (line) lines.push(line);
      return lines;
    };

    ctx.font = `${bodySize}px Arial, sans-serif`;
    const addressLines = wrapText(loc.address, textWidth).slice(0, 2);

 const middleLines = [
  ...addressLines,
  `Lat: ${loc.latitude.toFixed(5)}  Long: ${loc.longitude.toFixed(5)}  Accuracy: ${Math.round(loc.accuracy || 0)}m`,
];

    const now = new Date();
    const dateTime = now.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "medium",
    });

    const titleHeight = titleSize * 1.3;
    const footerHeight = footerSize * 1.5;
    const gap = Math.max(4, width * 0.004);

    const cardHeight =
      padding * 2 +
      titleHeight +
      middleLines.length * lineHeight +
      gap +
      footerHeight;

    const cardY = height - cardHeight - height * 0.025;
    const radius = Math.max(10, width * 0.012);

    // Rounded GPS card
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardWidth, cardHeight, radius);
    ctx.fillStyle = "rgba(0, 0, 0, 0.70)";
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const textX = cardX + padding;
    let y = cardY + padding;

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = `600 ${titleSize}px Arial, sans-serif`;
    ctx.fillStyle = "#e5e7eb";

    ctx.fillText(
      loc.cityState || "Shop Location Stamped",
      textX,
      y,
      textWidth
    );

    y += titleHeight;
    ctx.font = `${bodySize}px Arial, sans-serif`;
    ctx.fillStyle = "#e5e7eb";

   middleLines.forEach((line, index) => {
  ctx.fillText(line, textX, y, textWidth);
  y += lineHeight;
});

    y += gap;

ctx.font = `${footerSize}px Arial, sans-serif`;
ctx.textBaseline = "top";

// Date and time on the left
ctx.textAlign = "left";
ctx.fillStyle = "#a3a3a3";

ctx.fillText(
  dateTime,
  textX,
  y,
  textWidth * 0.55
);

// EG Merchant Camera on the right
ctx.textAlign = "right";
ctx.fillStyle = "#e5e7eb";
ctx.font = `bold ${footerSize}px Arial, sans-serif`;

ctx.fillText(
  "EG Merchant Camera",
  cardX + cardWidth - padding,
  y,
  textWidth * 0.40
);

ctx.textAlign = "left";
  }

  animFrameRef.current = requestAnimationFrame(drawCanvasFrame);
};


  const handleStartRecording = () => {
    if (!videoLocation) {
      setErrorMsg("GPS location is required before recording shop video.");
      return;
    }

    try {
      chunksRef.current = [];
      setRecordingSeconds(0);
      setIsRecording(true);
      setErrorMsg("");


      const canvas = canvasRef.current;
      const canvasStream = canvas.captureStream(30);
      const videoTrack = canvasStream?.getVideoTracks()?.[0];
      const audioTrack = streamRef.current?.getAudioTracks()?.[0];

      // Cleanly wrap into a new MediaStream to prevent WebKit encoder drops
      const streamTracks = [videoTrack].filter(Boolean);
      if (audioTrack && audioTrack.readyState === "live") {
        streamTracks.push(audioTrack);
      }
      const recordStream = new MediaStream(streamTracks);

      const isSafari =
        typeof navigator !== "undefined" &&
        (/^((?!chrome|android).)*safari/i.test(navigator.userAgent) ||
          /iPad|iPhone|iPod/.test(navigator.userAgent));

      const candidateMimes = isSafari
        ? ["video/mp4"]
        : [
            "video/webm;codecs=vp8,opus",
            "video/webm;codecs=vp8",
            "video/webm",
            "video/mp4",
          ];

      let mimeType = "";
      for (const candidate of candidateMimes) {
        if (
          typeof MediaRecorder !== "undefined" &&
          MediaRecorder.isTypeSupported(candidate)
        ) {
          mimeType = candidate;
          break;
        }
      }

      const recorder = new MediaRecorder(
        recordStream,
        mimeType ? { mimeType, videoBitsPerSecond: 1500000 } : {}
      );
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onerror = (e) => {
        console.error("MediaRecorder recording error:", e);
        setErrorMsg("Video recording failed. Please retry.");
        setIsRecording(false);
        stopCameraStream();
      };

      recorder.onstop = () => {
        let posterUrl = null;
        try {
          if (canvasRef.current) {
            posterUrl = canvasRef.current.toDataURL("image/jpeg", 0.85);
          }
        } catch (e) {
          console.warn("Poster generation error:", e);
        }

        if (animFrameRef.current) {
          cancelAnimationFrame(animFrameRef.current);
          animFrameRef.current = null;
        }

        if (!chunksRef.current.length) {
          console.error("MediaRecorder produced 0 chunks");
          setErrorMsg("Recording produced no video data. Please try again.");
          stopCameraStream();
          setIsRecording(false);
          return;
        }

        const actualMime =
          recorder.mimeType || mimeType || (isSafari ? "video/mp4" : "video/webm");
        const recordedBlob = new Blob(chunksRef.current, {
          type: actualMime,
        });

        console.log(
          "[Shop Video] Recorded blob size:",
          recordedBlob.size,
          "bytes, MIME:",
          actualMime
        );

        if (!recordedBlob.size) {
          console.error("MediaRecorder produced 0-byte blob");
          setErrorMsg("Video recording was empty. Please retry.");
          stopCameraStream();
          setIsRecording(false);
          return;
        }

        const isMp4 = actualMime.includes("mp4");
        const ext = isMp4 ? "mp4" : "webm";
        const fileMime = isMp4 ? "video/mp4" : "video/webm";

        const videoFile = new File(
          [recordedBlob],
          `shop_video_${Date.now()}.${ext}`,
          {
            type: fileMime,
          }
        );
        const previewUrl = URL.createObjectURL(videoFile);

        setVideoPoster(posterUrl);
        setRecordedVideo(videoFile);
        setVideoPreview(previewUrl);
        stopCameraStream();
      };

      recorder.start(500);

      recordingIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => {
          const nextSec = prev + 1;
          if (nextSec >= MAX_SECONDS) {
            handleStopRecording();
          }
          return nextSec;
        });
      }, 1000);
    } catch (err) {
      console.error("Recording error:", err);
      setErrorMsg("Failed to start video recording. Please retry.");
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };
  
  const handleRetake = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {}
    }
    chunksRef.current = [];
    if (videoPreview) {
      URL.revokeObjectURL(videoPreview);
    }
    setVideoPreview(null);
    setVideoPoster(null);
    setRecordedVideo(null);
    setIsRecording(false);
    setRecordingSeconds(0);
    setErrorMsg("");

    startCamera(facingMode);
  };

  const handleSubmit = async () => {
    if (!recordedVideo) {
      setErrorMsg("Please record a walkaround video first.");
      return;
    }

    if (recordingSeconds < MIN_SECONDS) {
      setErrorMsg(`Video must be at least ${MIN_SECONDS} seconds long.`);
      return;
    }

    setErrorMsg("");
    setSubmitting(true);
    try {
      const shopIdVal = shop?.shop_id || shop?.id ? String(shop.shop_id || shop.id) : "";
      const res = await submitShopVideoVerification({
        shop_video: recordedVideo,
        shop_id: shopIdVal,
      });

      if (res?.success === 1 || res?.status === true) {
        onSuccess();
        onClose();
      } else {
        setErrorMsg(res?.message || "Shop video submission failed. Please try again.");
      }
    } catch (err) {
      setErrorMsg(err?.message || "Shop video submission failed.");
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
              {step === "guide" ? "Shop Video Guidelines" : "Shop Video Verification"}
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
                Please read the following instructions before recording your shop video:
              </h4>

              <div className="mt-3.5 space-y-2.5">
                <div className="flex items-start gap-2.5 text-[12.5px] text-text-2 leading-relaxed">
                  <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-teal-soft text-teal font-bold text-[11px] mt-0.5">
                    1
                  </span>
                  <span>Record a clear video of your shop with good lighting.</span>
                </div>
                <div className="flex items-start gap-2.5 text-[12.5px] text-text-2 leading-relaxed">
                  <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-teal-soft text-teal font-bold text-[11px] mt-0.5">
                    2
                  </span>
                  <span>Show the shop's entrance, signboard, and shop name clearly.</span>
                </div>
                <div className="flex items-start gap-2.5 text-[12.5px] text-text-2 leading-relaxed">
                  <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-teal-soft text-teal font-bold text-[11px] mt-0.5">
                    3
                  </span>
                  <span>Slowly move the camera to show the inside of the shop and the products or inventory available.</span>
                </div>
                <div className="flex items-start gap-2.5 text-[12.5px] text-text-2 leading-relaxed">
                  <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-teal-soft text-teal font-bold text-[11px] mt-0.5">
                    4
                  </span>
                  <span>Ensure the video is stable, clear, and not blurry.</span>
                </div>
                <div className="flex items-start gap-2.5 text-[12.5px] text-text-2 leading-relaxed">
                  <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-teal-soft text-teal font-bold text-[11px] mt-0.5">
                    5
                  </span>
                  <span>Make sure your shop is easily identifiable and avoid recording in dark or noisy conditions.</span>
                </div>
                <div className="flex items-start gap-2.5 text-[12.5px] text-text-2 leading-relaxed">
                  <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-teal-soft text-teal font-bold text-[11px] mt-0.5">
                    6
                  </span>
                  <span>Record the video in one continuous take without editing or interruptions.</span>
                </div>
                <div className="flex items-start gap-2.5 text-[12.5px] text-text-2 leading-relaxed">
                  <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-teal-soft text-teal font-bold text-[11px] mt-0.5">
                    7
                  </span>
                  <span>Ensure the video is genuine and shows your actual business location.</span>
                </div>
              </div>
            </div>

            {/* Important Notice */}
            <div className="mt-3.5 rounded-xl border border-amber-300/80 bg-amber-500/10 p-3 text-[12px] text-amber-900 dark:text-amber-200">
              <p className="font-semibold leading-relaxed">
                ⚠️ <strong className="font-bold">Important:</strong> Please grant camera permission and location permission ensure your shop is ready before you start recording.
              </p>
              <p className="mt-1 text-[11.5px] text-amber-800 dark:text-amber-300 font-medium">
                Tap “Start Recording” when you are ready to proceed with Shop Video KYC verification.
              </p>
            </div>

            {/* Action button to proceed to camera */}
            <div className="mt-5">
              <button
                type="button"
                onClick={handleProceedToRecording}
                className="w-full rounded-xl bg-red-600 py-3.5 font-display text-[14px] font-bold text-white shadow-md hover:bg-red-700 active:scale-[0.99] transition cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Start Recording</span>
                <span>→</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3">
            <div className="flex items-center justify-between text-[12px]">
              <p className="text-[12.5px] text-text-2">
                Record a 10–15s walkaround video showing shop entrance and interior stock with live GPS stamp.
              </p>
              {!isRecording && !recordedVideo && (
                <button
                  type="button"
                  onClick={handleBackToGuide}
                  className="shrink-0 text-[11.5px] font-bold text-teal hover:underline cursor-pointer ml-2"
                >
                  ‹ Guidelines
                </button>
              )}
            </div>

            <div className="mt-3 flex flex-col items-center gap-3">
              {/* Camera Frame */}
              <div className="relative h-80 w-full overflow-hidden rounded-2xl border-2 border-border bg-black">
                {/* Live Camera Stream (always mounted to prevent DOM ref disconnect) */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="hidden"
                />

                {/* Live Canvas with live GPS stamp (hidden only while viewing recorded preview) */}
                <canvas
                  ref={canvasRef}
                  className={`absolute inset-0 h-full w-full ${recordedVideo ? "hidden" : "block"}`}
                />

                {/* Recorded Video Preview Player */}
                {recordedVideo && videoPreview ? (
                  <div className="absolute inset-0 z-10 bg-black flex items-center justify-center">
                    <video
                      key={videoPreview}
                      src={videoPreview}
                      poster={videoPoster || undefined}
                      controls
                      autoPlay
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : null}

                {/* Live Camera Controls Overlay (visible only before recording is completed) */}
                {!recordedVideo && (
                  <>
                    {/* Flip camera button */}
                    {!isRecording && (
                      <button
                        type="button"
                        onClick={toggleFacingMode}
                        className="absolute right-3 top-3 z-20 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-xs hover:bg-black/80 transition cursor-pointer"
                      >
                        <span>{facingMode === "environment" ? "Back Cam" : "Front Cam"}</span>
                      </button>
                    )}

                    {/* Live Recording Overlay Badge */}
                    {isRecording && (
                      <div className="absolute left-3 top-3 z-20 flex items-center gap-2 rounded-full bg-red-600/90 px-3 py-1 text-[12px] font-bold text-white shadow-md">
                        <span className="h-2.5 w-2.5 rounded-full bg-white animate-ping" />
                        <span>REC {recordingSeconds}s / {MAX_SECONDS}s</span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Location status badge */}
              {!recordedVideo && (
                <div className="w-full">
                  {locationLoading && (
                    <div className="flex items-center justify-center gap-2 rounded-xl bg-surface-2 p-2 text-[12px] font-semibold text-text-2">
                      <span className="h-3 w-3 rounded-full bg-primary animate-ping" />
                      Fetching GPS location & address...
                    </div>
                  )}

                  {videoLocation && !locationLoading && (
                    <div className="flex items-center justify-between rounded-xl bg-teal-soft/60 px-3 py-2 text-[11.5px] font-semibold text-teal">
                      <div className="w-3/4 truncate">📍 {videoLocation.address}</div>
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
              {!recordedVideo ? (
                <div className="flex w-full gap-2">
                  {!isRecording ? (
                    <button
                      disabled={locationLoading || !videoLocation}
                      onClick={handleStartRecording}
                      className="flex-1 rounded-xl bg-red-600 py-3 font-display text-[14px] font-bold text-white shadow-sm hover:bg-red-700 disabled:opacity-50 transition cursor-pointer"
                    >
                      Start Video Recording
                    </button>
                  ) : (
                    <button
                      onClick={handleStopRecording}
                      className="flex-1 rounded-xl bg-black py-3 font-display text-[14px] font-bold text-white shadow-sm hover:bg-gray-900 transition cursor-pointer"
                    >
                      ⏹ Stop Recording ({recordingSeconds}s)
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex w-full gap-2">
                  <button
                    onClick={handleRetake}
                    className="flex-1 rounded-xl border border-border bg-surface-2 py-3 font-display text-[14px] font-bold text-text hover:bg-surface transition cursor-pointer"
                  >
                    ↻ Retake Video
                  </button>
                  <button
                    disabled={submitting}
                    onClick={handleSubmit}
                    className="flex-1 rounded-xl bg-primary py-3 font-display text-[14px] font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
                  >
                    {submitting ? "Uploading..." : "Submit Shop Video"}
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
