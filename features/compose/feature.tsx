import { defineFeature, type RolePanelProps } from "@/core/registry/types";
import { Compose } from "./Compose";

function RolePanel({ profile, enabledFeatures }: RolePanelProps) {
  if (!enabledFeatures.includes("intent-extract")) return null;
  const speech = enabledFeatures.includes("input-speech") && !!process.env.ELEVENLABS_API_KEY?.trim();
  return <Compose key={profile.id} profile={profile} speech={speech} />;
}

export default defineFeature({
  id: "compose",
  title: "Nachricht schreiben",
  RolePanel,
});
