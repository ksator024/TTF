import type { Profile } from "@/core/contract";

/** Seed „Demo-Team“ – einzige Stelle mit Personennamen. */
export const mockSender: Profile = {
  id: "p-anna",
  name: "Anna",
  language: "de",
  needs: ["text", "audio"],
  verbosity: "short",
  situation: "default",
  voiceId: "X24RLWYDIeMiMSGYB7Nq", // vorab geklonte Demo-Stimme (#74)
};

export const mockProfileVisual: Profile = {
  id: "p-ben",
  name: "Ben",
  language: "de",
  needs: ["visual", "text"],
  verbosity: "short",
  situation: "default",
};

export const mockProfileDriving: Profile = {
  id: "p-carla",
  name: "Carla",
  language: "de",
  needs: ["audio", "text"],
  verbosity: "short",
  situation: "driving",
};

export const mockProfileEnglish: Profile = {
  id: "p-david",
  name: "David",
  language: "en",
  needs: ["text"],
  verbosity: "long",
  situation: "default",
};

export const mockProfiles: Profile[] = [mockSender, mockProfileVisual, mockProfileDriving, mockProfileEnglish];

/** Default-Mock für Features, die „irgendein Profil“ brauchen. */
export const mockProfile: Profile = mockProfileEnglish;
