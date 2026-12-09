"use client";

import { useState,useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/lib/auth/store";
import { useTheme } from "@/lib/store/theme";
import { useLanguageStore } from "@/lib/store/languageStore";
import { useToast } from "@/components/ui/Toast";
import { Sheet } from "@/components/ui/Sheet";
import { MenuGroup, MenuRow } from "@/features/profile/components/MenuRow";
import { ICONS } from "@/features/profile/icons";
import { ChangePinSheet } from "@/features/profile/components/ChangePinSheet";
import { ResetPinOtpSheet } from "@/features/profile/components/ResetPinOtpSheet";
import { LanguageSelectionSheet } from "@/features/profile/components/LanguageSelectionSheet";

function initials(name) {
  const parts = name.trim().split(/\s+/);
  return parts.slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export default function ProfilePage() {
  const router = useRouter();
  const { t } = useTranslation(["profile", "common"]);
  const merchant = useAuthStore((s) => s.merchant);
  const clear = useAuthStore((s) => s.clear);
  const theme = useTheme();
  const toast = useToast((t) => t.show);
  const language = useLanguageStore((s) => s.language);

  const [langOpen, setLangOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [resetOtpOpen, setResetOtpOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [data,setData] = useState({})

useEffect(() => {
  try {
    const storedData = sessionStorage.getItem("dashboard_data_session");

    if (!storedData) {
      console.log("dashboard_data_session not found");
      return;
    }

    let parsedData = JSON.parse(storedData);

    if (typeof parsedData === "string") {
      parsedData = JSON.parse(parsedData);
    }
    console.log("Dashboard Session Data:", parsedData);
    setData(parsedData);
  } catch (error) {
    console.error("Error reading dashboard session:", error);
  }
}, []);


  const name = data?.name || "Ramesh Kumar";
  const shop = merchant?.shopName || "Shri Balaji Mobile Store";
  const isKycDone = merchant?.isKycCompleted === true || merchant?.kycStatus === "verified";
  const kycLabel = isKycDone ? "KYC Verified" : "KYC Pending";
  const kycTone = isKycDone ? "bg-teal-soft text-teal" : "bg-orange-soft text-orange";
  const LANG_DISPLAY_NAMES = {
    en: "English",
    hi: "हिंदी (Hindi)",
    te: "తెలుగు (Telugu)",
    ta: "தமிழ் (Tamil)",
    ml: "മലയാളം (Malayalam)",
    kn: "ಕನ್ನಡ (Kannada)",
    bn: "বাংলা (Bengali)",
  };
  const currentLangLabel = LANG_DISPLAY_NAMES[language] || "English";
  
  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-violet px-5 py-5 text-white">
        {/* Profile Header */}
        <div className="mb-4 inline-flex rounded-3xl border border-white/20 bg-white/10 px-2 py-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-white">
            {data?.user_type || "Merchant"} Profile
          </span>
        </div>  

        <div className="flex items-center gap-4">
          {/* Profile Initials */}
          <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full border-2 border-white/25 bg-white/20 font-display text-2xl font-bold shadow-inner">
            {initials(name || "User")}
          </div>

          {/* Profile Details */}
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-xl font-bold tracking-tight">
              {name || "User"}
            </div>

            <div className="mt-1 truncate text-sm font-medium text-white/90">
              {data?.shop_name || "Shop not added"}
            </div>

            {/* Email */}
            <div className="mt-2 flex min-w-0 items-center gap-1.5 text-xs text-white/75">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
              <span className="truncate">
                {data?.email || "—"}
              </span>
            </div>
          </div>
        </div>
</div>

      <MenuGroup label={t("profile:sections.account")}>
        <MenuRow icon={<g dangerouslySetInnerHTML={{ __html: ICONS.user }} />} iconBg="var(--primary-soft)" iconColor="var(--primary)" title={t("profile:menu.personalDetails")} sub={t("profile:menu.personalDetailsSub")} onClick={() => router.push("/profile/personal")} />
        <MenuRow icon={<g dangerouslySetInnerHTML={{ __html: ICONS.shop }} />} iconBg="var(--accent-soft)" iconColor="var(--accent)" title={t("profile:menu.shopDetails")} sub={t("profile:menu.shopDetailsSub")} onClick={() => router.push("/profile/shop")} />
        <MenuRow icon={<g dangerouslySetInnerHTML={{ __html: ICONS.bank }} />} iconBg="var(--teal-soft)" iconColor="var(--teal)" title={t("profile:banks.title")} sub={t("profile:banks.subtitle")} onClick={() => router.push("/profile/banks")} />
        <MenuRow icon={<g dangerouslySetInnerHTML={{ __html: ICONS.doc }} />} iconBg="var(--violet-soft)" iconColor="var(--violet)" title={t("profile:menu.kycDocs")} sub={kycLabel} onClick={() => router.push("/profile/kyc-docs")} />
      </MenuGroup>

      <MenuGroup label={t("profile:sections.appSettings", "Settings")}>
        <MenuRow
          icon={<g dangerouslySetInnerHTML={{ __html: ICONS.moon }} />} iconBg="var(--primary-soft)" iconColor="var(--primary)"
          title={t("profile:menu.DarkMode", "Dark Mode")}
          right={
            <span
              onClick={(e) => { e.stopPropagation(); theme.toggle(); }}
              className={`relative h-6 w-11 flex-none rounded-full transition ${theme.dark ? "bg-primary" : "bg-border"}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${theme.dark ? "left-[22px]" : "left-0.5"}`} />
            </span>
          }
          onClick={() => theme.toggle()}
        />
        <MenuRow icon={<g dangerouslySetInnerHTML={{ __html: ICONS.globe }} />} iconBg="var(--teal-soft)" iconColor="var(--teal)" title={t("profile:menu.appLanguage")} sub={currentLangLabel} onClick={() => setLangOpen(true)} />
        <MenuRow icon={<g dangerouslySetInnerHTML={{ __html: ICONS.pin }} />} iconBg="var(--orange-soft)" iconColor="var(--orange)" title={t("profile:menu.changeMpin")} sub={t("profile:menu.changeMpinSub")} onClick={() => setPinOpen(true)} />
        <MenuRow icon={<g dangerouslySetInnerHTML={{ __html: ICONS.keyboard }} />} iconBg="var(--violet-soft)" iconColor="var(--violet)" title={t("profile:menu.resetMpinOtp")} sub={t("profile:menu.resetMpinOtpSub")} onClick={() => setResetOtpOpen(true)} />
      </MenuGroup>

      <MenuGroup label={t("profile:sections.support")}>
        <MenuRow icon={<g dangerouslySetInnerHTML={{ __html: ICONS.help }} />} iconBg="var(--violet-soft)" iconColor="var(--violet)" title={t("profile:menu.Help & Support")} sub={t("profile:menu.HelpSupportSub")} onClick={() => router.push("/profile/support")} />
        <MenuRow iconImage="/B-mnemonic-reverse.png" iconBg="var(--primary)" title={t("profile:menu.complaints")} sub={t("profile:menu.complaintsSub")} onClick={() => router.push("/profile/complaint-registration")} />
        <MenuRow icon={<g dangerouslySetInnerHTML={{ __html: ICONS.logout }} />} iconBg="var(--accent-soft)" iconColor="var(--accent)" title={t("profile:logoutModal.confirm")} danger onClick={() => setLogoutOpen(true)} right={<span />} />
      </MenuGroup>

      <div className="pb-2 text-center text-[11px] text-text-3">EG Merchant · v0.1.0</div>

      {/* Language sheet */}
      <LanguageSelectionSheet open={langOpen} onClose={() => setLangOpen(false)} />

      <ChangePinSheet open={pinOpen} onClose={() => setPinOpen(false)} />
      <ResetPinOtpSheet open={resetOtpOpen} onClose={() => setResetOtpOpen(false)} mobile={merchant?.mobile || merchant?.phone || ""} />

      {/* Logout confirm */}
      <Sheet open={logoutOpen} onClose={() => setLogoutOpen(false)}>
        <div className="font-display text-[15px] font-semibold">{t("profile:logoutModal.title")}</div>
        <p className="mt-2 text-[12.5px] text-text-2">{t("profile:logoutModal.description")}</p>
        <div className="mt-4 flex gap-2.5">
          <button onClick={() => setLogoutOpen(false)} className="flex-1 rounded-xl border-[1.5px] border-border bg-surface py-3 font-display text-[13px] font-semibold">{t("common:cancel")}</button>
          <button onClick={() => { clear(); router.push("/"); toast(t("profile:logoutModal.loggedOut")); }} className="flex-1 rounded-xl bg-accent py-3 font-display text-[13px] font-semibold text-white">{t("profile:logoutModal.confirm")}</button>
        </div>
      </Sheet>
    </div>
  );
}
