import { Messenger } from "@/features/messenger/Messenger";

export const metadata = { title: "Meant" };

/** Vollbild-Messenger (#102): kein Wrapper, kein Padding – Messenger liest Profil selbst. */
export default function AppPage() {
  return <Messenger />;
}
