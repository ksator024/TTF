import { outputChat } from "./adapter";
import { ChatView } from "./ChatView";

// Wird von der Core-Registry (#18) automatisch gefunden.
export const feature = {
  id: "output-chat",
  title: "Chat",
  outputs: [outputChat],
  OutputView: ChatView,
};

export default feature;
