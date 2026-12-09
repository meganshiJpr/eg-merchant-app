"use client";

import React, { useRef, useState, useEffect } from "react";
import QRCode from "react-qr-code";
import { buildUpiUri, sanitizeAmountInput } from "../utils/upiUri";
import { generateQrImageCard } from "../utils/qrImageGenerator";

const QUICK_AMOUNTS = [10, 50, 100, 500];

export function QrCodeCard({
  upiList = [],
  selectedId,
  onSelectUpi,
  merchantName = "EG Merchant",
  amount,
  onAmountChange,
  onEditUpi,
  onDeleteUpi,
  onToast,
}) {
  const containerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [sharing, setSharing] = useState(false);

  // Sync activeIndex with selectedId prop
  useEffect(() => {
    if (!upiList || upiList.length === 0) return;
    const idx = upiList.findIndex((item) => item.id === selectedId);
    if (idx !== -1 && idx !== activeIndex) {
      setActiveIndex(idx);
      if (containerRef.current) {
        const width = containerRef.current.offsetWidth;
        containerRef.current.scrollTo({
          left: idx * width,
          behavior: "smooth",
        });
      }
    }
  }, [selectedId, upiList]);

  // Handle horizontal swipe/scroll event
  const handleScroll = () => {
    if (!containerRef.current || upiList.length <= 1) return;
    const { scrollLeft, offsetWidth } = containerRef.current;
    if (offsetWidth === 0) return;
    const index = Math.round(scrollLeft / offsetWidth);
    if (index >= 0 && index < upiList.length && index !== activeIndex) {
      setActiveIndex(index);
      onSelectUpi?.(upiList[index].id);
    }
  };

  const scrollToSlide = (idx) => {
    if (!containerRef.current || idx === activeIndex) return;
    const width = containerRef.current.offsetWidth;
    containerRef.current.scrollTo({
      left: idx * width,
      behavior: "smooth",
    });
    setActiveIndex(idx);
    onSelectUpi?.(upiList[idx]?.id);
  };

  const currentUpi = upiList[activeIndex] || upiList[0];

  const handleInputChange = (e) => {
    const raw = e.target.value;
    const sanitized = sanitizeAmountInput(raw);
    onAmountChange(sanitized);
  };

  const handleChipClick = (val) => {
    const strVal = String(val);
    if (amount === strVal) {
      onAmountChange("");
    } else {
      onAmountChange(strVal);
    }
  };

  // Share functionality: only shares the branded QR Code image
  const handleShare = async () => {
    if (!currentUpi?.upiId || sharing) return;

    try {
      setSharing(true);

      // Find active slide's SVG QR code element
      const activeSlide = containerRef.current?.children[activeIndex];
      const svgElement = activeSlide?.querySelector("svg");

      if (!svgElement) {
        onToast?.("Unable to locate QR code element.");
        return;
      }

      const generated = await generateQrImageCard({
        svgElement,
        upiId: currentUpi.upiId,
        merchantName,
        amount,
      });

      const { file, dataUrl, fileName } = generated;

      // Share only the image file via native ShareSheet (WhatsApp, AirDrop, etc.)
      if (
        typeof navigator !== "undefined" &&
        navigator.share &&
        file &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: `${merchantName} QR Code`,
        });
        return;
      }

      // Fallback for browsers/devices without file sharing support: download image
      if (dataUrl && fileName) {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        onToast?.("QR Code image downloaded successfully!");
      } else {
        onToast?.("Sharing is not supported on this device.");
      }
    } catch (err) {
      if (err?.name === "AbortError") return; // User closed share sheet
      console.error("Share image failed:", err);
      onToast?.("Failed to share QR Code image.");
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="w-full rounded-3xl border border-border bg-surface p-5 sm:p-6 shadow-xs flex flex-col items-center">
      <div className="flex w-full items-center justify-center gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display text-center text-[15px] sm:text-[16px] font-bold text-primary tracking-wide truncate">
            {currentUpi?.upiId || "No UPI ID"}
          </span>
        </div>

        <div className="flex items-center gap-1 flex-none">
          <button
            type="button"
            onClick={() => onEditUpi?.(currentUpi)}
            aria-label="Edit UPI ID"
            title="Edit UPI ID"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-1 transition cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => onDeleteUpi?.(currentUpi)}
            aria-label="Delete UPI ID"
            title="Delete UPI ID"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-accent/80 hover:bg-accent-soft/30  transition cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
              <path d="M5.755 20.283 4 8h16l-1.755 12.283A2 2 0 0 1 16.265 22H7.735a2 2 0 0 1-1.98-1.717ZM21 4h-5V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v1H3a1 1 0 0 0 0 2h18a1 1 0 0 0 0-2Z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Horizontal Swipeable QR Carousel */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="mt-4 flex w-full overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar"
        style={{ scrollSnapType: "x mandatory" }}
      >
        {upiList.map((item, idx) => {
          const itemUri = buildUpiUri({
            upiId: item.upiId,
            merchantName,
            amount,
          });

          return (
            <div
              key={item.id || idx}
              className="w-full flex-shrink-0 snap-center flex flex-col items-center justify-center px-2 py-1"
            >
              <div className="rounded-2xl bg-white p-4 shadow-2xs border border-border/60">
                {itemUri ? (
                  <QRCode
                    value={itemUri}
                    size={220}
                    level="M"
                    className="h-auto max-w-full"
                  />
                ) : (
                  <div className="flex h-[220px] w-[220px] items-center justify-center bg-surface-2 text-text-3 text-xs">
                    Unable to generate QR
                  </div>
                )}
              </div>

              <p className="mt-3 text-[13.5px] font-medium text-text-2">
                Scan this QR code to pay
              </p>
              {item.isPrimary ? (
                <span className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-primary">
                  <span>Primary UPI ID</span>
                </span>
              ) : (
                <span className="mt-1 text-[10  px] text-text-3">
                  Swipe to switch QR codes
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Line Indicators for Multiple QR Codes */}
      {upiList.length > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {upiList.map((item, idx) => {
            const isActive = activeIndex === idx;
            return (
              <button
                key={item.id || idx}
                type="button"
                onClick={() => scrollToSlide(idx)}
                aria-label={`Switch to QR code ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  isActive
                    ? "w-6 bg-primary"
                    : "w-2 bg-border hover:bg-text-3"
                }`}
              />
            );
          })}
        </div>
      )}

      <div className="mt-5 w-full">
        <div className="relative flex items-center">
          <span className="absolute left-3.5 font-display text-[15px] font-semibold text-text-2">
            ₹
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={handleInputChange}
            placeholder="Enter amount"
            className="w-full rounded-xl border border-border bg-surface-2/80 pl-8 pr-9 py-3 text-[14px] font-semibold text-text-1 placeholder:text-text-3 outline-none focus:border-primary focus:bg-surface transition"
          />
          {amount ? (
            <button
              type="button"
              onClick={() => onAmountChange("")}
              aria-label="Clear amount"
              className="absolute right-3 flex h-5 w-5 items-center justify-center rounded-full bg-text-3/20 text-[11px] font-bold text-text-2 hover:bg-text-3/30 transition cursor-pointer"
            >
              ✕
            </button>
          ) : null}
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2">
          {QUICK_AMOUNTS.map((amt) => {
            const isSelected = String(amt) === String(amount);
            return (
              <button
                key={amt}
                type="button"
                onClick={() => handleChipClick(amt)}
                className={`rounded-xl border py-2.5 text-[13px] font-semibold transition cursor-pointer ${
                  isSelected
                    ? "border-primary bg-primary text-white shadow-2xs font-bold"
                    : "border-border bg-surface-2 text-text-2 hover:bg-surface-2/60"
                }`}
              >
                ₹{amt}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex w-full justify-center mt-5">
        <button
          type="button"
          onClick={handleShare}
          disabled={sharing}
          className="flex items-center justify-center gap-2 w-full rounded-xl bg-primary p-2 text-[12px] font-semibold text-white transition hover:opacity-90 cursor-pointer"
        >
          {sharing ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Preparing QR Code...</span>
            </>
          ) : (
            <>
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5 fill-current"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7a3.1 3.1 0 0 0 0-1.39l7.05-4.11a3 3 0 1 0-.94-1.74L7.97 9.57a3 3 0 1 0 0 4.86l7.12 4.16a3 3 0 1 0 2.91-2.51Z" />
                </svg>
              <span>Share QR Code</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
