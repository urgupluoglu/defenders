import { openChallenge, type Invitation } from "./challenge";

// The challenge this page was opened with, until the player declines it.
export const rival: { invitation: Invitation; decline(): void } = {
  invitation: openChallenge(location.hash),
  decline() {
    rival.invitation = {};
    history.replaceState(null, "", location.pathname + location.search);
  },
};
// Pasting a new link into an open game only changes the hash.
addEventListener("hashchange", () => location.reload());
