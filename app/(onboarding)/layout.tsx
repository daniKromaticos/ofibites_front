import { ReactNode } from "react";

import { CamposCrema } from "@/shared/context/campos-crema";

export default function OnboardingLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <CamposCrema>{children}</CamposCrema>;
}
