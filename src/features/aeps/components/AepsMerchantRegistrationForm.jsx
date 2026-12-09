"use client";

import { useState } from "react";
import {
  FIELD_CONFIG,
  DEFAULT_SECTIONS,
  HIDDEN_FIELDS,
  isFieldDisabled,
  formatCamelCase,
  resolveFieldOptions,
} from "../config/onboardingConfig";

function FieldWrapper({ label, required = true, children, disabled = false }) {
  return (
    <div className="block min-w-0">
      <div className="flex items-center justify-between">
        <label className={`text-xs font-medium ${disabled ? "text-slate-500" : "text-slate-700"}`}>
          {label}
          {required && !disabled && <span className="ml-1 text-red-500">*</span>}
        </label>
      </div>
      {children}
    </div>
  );
}

function SingleDynamicField({ field, value, onChange, optionsPool, disabled = false }) {
  const [showPassword, setShowPassword] = useState(false);
  const config = FIELD_CONFIG[field.name] || {};

  const type = field.type || config.type || "text";
  const label = field.label || config.label || formatCamelCase(field.name);
  const isRequired = Boolean(field.required);
  const placeholder = config.placeholder || `Enter ${label.toLowerCase()}`;
  const colSpanClass = config.colSpan === 2 ? "sm:col-span-2" : "";

  // Dropdown
  if (type === "select") {
    const options = resolveFieldOptions(field, optionsPool);

    return (
      <div className={colSpanClass}>
        <FieldWrapper label={label} required={isRequired} disabled={disabled}>
          <div className="relative mt-1.5">
            <select
              name={field.name}
              value={value || ""}
              onChange={onChange}
              required={isRequired && !disabled}
              disabled={disabled}
              className={`w-full appearance-none rounded-lg border px-3 py-3 pr-9 text-sm outline-none transition ${
                disabled
                  ? "border-slate-200 bg-slate-100 text-slate-600 cursor-not-allowed"
                  : "border-slate-200 bg-white text-slate-800 focus:border-[#0112FE] focus:ring-2 focus:ring-blue-100 cursor-pointer"
              }`}
            >
              <option value="">{config.placeholder || `Choose ${label}`}</option>
              {options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {!disabled && (
              <svg
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
        </FieldWrapper>
      </div>
    );
  }

  // Password / Masked Aadhaar
  if (type === "password" || config.isAadhaar) {
    return (
      <div className={colSpanClass}>
        <FieldWrapper label={label} required={isRequired} disabled={disabled}>
          <div className="relative mt-1.5">
            <input
              type={showPassword ? "text" : "password"}
              name={field.name}
              value={value || ""}
              onChange={(e) => {
                const val = config.isAadhaar ? e.target.value.replace(/\D/g, "") : e.target.value;
                onChange({ target: { name: field.name, value: val, type: "text" } });
              }}
              required={isRequired && !disabled}
              disabled={disabled}
              maxLength={config.maxLength}
              inputMode={config.inputMode || "numeric"}
              placeholder={placeholder}
              autoComplete="off"
              className={`w-full rounded-lg border px-3 py-3 pr-14 text-sm font-mono tracking-wider outline-none placeholder:font-sans placeholder:text-xs placeholder:tracking-normal placeholder:text-slate-400 ${
                disabled
                  ? "border-slate-200 bg-slate-100 text-slate-600 cursor-not-allowed"
                  : "border-slate-200 bg-white text-slate-800 focus:border-[#0112FE] focus:ring-2 focus:ring-blue-100"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
              title={showPassword ? "Hide value" : "Show value"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </FieldWrapper>
      </div>
    );
  }

  // Text / Tel / Email / Number inputs
  return (
    <div className={colSpanClass}>
      <FieldWrapper label={label} required={isRequired} disabled={disabled}>
        <input
          type={type}
          name={field.name}
          value={value || ""}
          onChange={(e) => {
            let val = e.target.value;
            if (config.autoCapitalize === "characters") {
              val = val.toUpperCase();
            }
            if (config.inputMode === "numeric" && !config.type?.includes("number")) {
              val = val.replace(/\D/g, "");
            }
            onChange({ target: { name: field.name, value: val, type } });
          }}
          required={isRequired && !disabled}
          disabled={disabled}
          placeholder={placeholder}
          maxLength={config.maxLength}
          inputMode={config.inputMode}
          step={type === "number" ? "any" : undefined}
          className={`mt-1.5 w-full rounded-lg border px-3 py-3 text-sm outline-none placeholder:text-xs placeholder:text-slate-400 ${
            disabled
              ? "border-slate-200 bg-slate-100 text-slate-600 cursor-not-allowed"
              : "border-slate-200 bg-white text-slate-800 focus:border-[#0112FE] focus:ring-2 focus:ring-blue-100"
          }`}
        />
      </FieldWrapper>
    </div>
  );
}

export default function AepsMerchantRegistrationForm({
  form,
  onUpdateField,
  dynamicSections = [],
  optionsPool = {},
  prefilledFields = new Set(),
  submitting = false,
  error = "",
  onError,
  onSubmit,
  onBack,
}) {
  // Flatten all fields across sections so they appear continuously without section titles
  // Filters out HIDDEN_FIELDS (latitude, longitude, file uploads, checkboxes)
  const activeSections = dynamicSections && dynamicSections.length > 0 ? dynamicSections : DEFAULT_SECTIONS;
  const seenFieldNames = new Set();
  const allContinuousFields = activeSections
    .flatMap((sec) => sec.fields || [])
    .filter((field) => {
      if (HIDDEN_FIELDS.has(field.name)) return false;
      if (seenFieldNames.has(field.name)) return false;
      seenFieldNames.add(field.name);
      return true;
    });

  function validateSingleForm() {
    for (const field of allContinuousFields) {
      const config = FIELD_CONFIG[field.name] || {};
      const val = form[field.name];
      const valStr = String(val ?? "").trim();
      const label = field.label || config.label || formatCamelCase(field.name);

      if (field.required && !valStr) {
        if (typeof onError === "function") {
          onError(`Please complete ${label}.`);
        }
        return false;
      }

      if (valStr && config.regex && !config.regex.test(valStr)) {
        if (typeof onError === "function") {
          onError(config.errorMessage || `Invalid ${label}.`);
        }
        return false;
      }
    }

    if (typeof onError === "function") {
      onError("");
    }
    return true;
  }

  function handleSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (submitting) return;

    if (!validateSingleForm()) return;

    if (typeof onSubmit === "function") {
      onSubmit(e);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col rounded-2xl border border-slate-100 bg-white p-5 sm:p-7 shadow-sm"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <button
          type="button"
          onClick={onBack}
          disabled={submitting}
          className="text-xs font-semibold text-[#0112FE] hover:underline cursor-pointer"
        >
          ← Change Shop / Provider
        </button>

        <h1 className="text-base font-bold text-slate-900">Merchant Onboarding Application</h1>
      </div>

      {/* Continuous Grid of Active Fields */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {allContinuousFields.map((field) => (
          <SingleDynamicField
            key={field.name}
            field={field}
            value={form[field.name]}
            onChange={onUpdateField}
            optionsPool={optionsPool}
            disabled={isFieldDisabled(field.name, prefilledFields)}
          />
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600"
        >
          {error}
        </div>
      )}

      <div className="mt-7 flex gap-4 border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={onBack}
          disabled={submitting}
          className="flex flex-1 items-center justify-center rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition cursor-pointer"
        >
          Back
        </button>

        <button
          type="submit"
          disabled={submitting}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#0112FE] px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60 cursor-pointer shadow-xs"
        >
          {submitting ? (
            <>
              <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Submitting</span>
            </>
          ) : (
            <>
              <span>Submit</span>
              <span aria-hidden="true">→</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
