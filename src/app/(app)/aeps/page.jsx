"use client";

import React, { useState } from "react";
import { SubHeader } from "@/components/ui/SubHeader";
import AepsSingleOnBoardingForm from "@/features/aeps/components/AepsSingleOnBoardingForm";
import {useSearchParams} from "next/navigation";

export default function Page() {
  const [headerState, setHeaderState] = useState({
    title: "Banking Services",
    rightElement: null,
  });
   const searchParams = useSearchParams();
  const initialService = searchParams.get("service") || "";

  return (
    <div className="min-h-screen bg-bg">
      <SubHeader
        title={headerState.title}
        backHref="/"
        showImg={false}
        rightElement={headerState.rightElement}
      />
      <div className="mx-auto max-w-4xl">
        <AepsSingleOnBoardingForm onHeaderUpdate={setHeaderState}  initialService={initialService} />
      </div>
    </div>
  );
}

