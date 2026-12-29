# Twease · Client

Twease is a dating app for browsing profiles, making mutual matches, and chatting. The web and native clients share an Expo, React Native, and TypeScript codebase. Expo Router organizes the screens, and TanStack Query manages server data for profiles, likes, matches, and conversations.

## Android build setup

Before running Android prebuild or building the Android app, place the Firebase configuration for `com.hexxerrino.twease` at `./google-services.json`. Build jobs need that file in the project root too. The tracked [example configuration](google-services.example.json) shows its structure with placeholder values.

## Discovery deck

The [deck hook](hooks/useProfileDeck.ts) starts with two profiles so it can display the first card and prepare the next one after a small initial response. A single fetch loop then refills the buffer in progressively larger batches. Requests exclude profiles already buffered or involved in unresolved swipes. The API also filters out recorded swipes, so the two layers cover both local and persisted state.

The [deck screen](components/organisms/profile-deck/ProfileDeck.tsx) renders the active card and a prepared card underneath it. When both are ready, the hook appends background results to a ref and waits until the visible cards need updating before publishing the new deck to React. Keeping fetches and tail updates off the gesture path reduces waiting between cards and avoids unnecessary renders from background refills.

```mermaid
flowchart LR
    A["Fetch two profiles"] --> B["Render active and next cards"]
    A --> C["Refill the buffer in the background"]
    B --> D["Finish swipe animation"]
    D --> E["Advance to the next card"]
    D --> F["Submit swipe to the API"]
    F --> G["Apply results in swipe order"]
    G -->|"Daily limit reached"| H["Restore the card in its original position"]
```

Swipe requests can overlap. The client handles their results in gesture order, so a response that arrives early cannot reorder recovery on screen. A transient failure gives the card one more turn at the back of the deck. A daily-limit response returns it to its original position and shows when likes become available again.

## Live inbox and chat

The [WebSocket client](helpers/realtime.ts) connects while the app is active and online. Each event tells the client which data changed. Match events refresh the inbox, likes events are coalesced, and message events invalidate the conversation list and the affected conversation. TanStack Query fetches the updated data over HTTP. Reconnection uses exponential backoff with jitter and refreshes the inbox and message queries to catch up on changes missed while disconnected.

Chat history is loaded in cursor-based pages. A successful send updates the local message cache immediately, then refreshes the affected queries against the server. Android can also receive push notifications when a live connection is unavailable.

## Session lifecycle

The app supports magic links, email codes, and Google sign-in where available. Browsers use HTTP-only cookies, and native clients keep tokens in Expo SecureStore. The [API client](helpers/api.ts) coordinates concurrent refreshes before retrying a request. On supported browsers, Web Locks also coordinate refresh across tabs. When the session ends, the client clears protected query data before returning to sign-in.

## Scrapbook design

Twease uses cream paper and tan backing with terracotta for primary actions, ink blue for secondary actions, and muted mustard for tape and accents. Serif headings give the screens an editorial feel. Photo corners, stamps, stitching and short shadows create the scrapbook effect around a consistent reading order. Adobe’s warm earth-tone guidance informed the palette. The primary red on cream and ink-blue on cream combinations meet the WCAG AA minimum for normal text. [Adobe color theory](https://www.adobe.com/uk/creativecloud/design/discover/color-theory.html) · [W3C contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum)

| Profile information | UX in this branch |
| --- | --- |
| Display name, gender and date of birth | Keep setup short. Use labeled day, month and year fields for direct entry, with a calendar available after entering a year and month. Discovery displays age. |
| City, height, work and education | Offer optional context. Use short text fields and a numeric height field with the unit in its label. |
| Dating intent | Use a visible single-choice list and give the saved intent a prominent spot on the profile card. |
| Bio and interests | Offer a writing prompt in the bio and a mix of suggested and custom interest tags. |
| Pronouns, profile prompts and lifestyle details | Candidates for future work with explicit visibility controls for sensitive information. These would need profile data support. |

Bumble groups optional context into profile badges and makes intentions editable. Hinge uses prompts to help people start conversations and provides visibility choices for some identity fields. Twease uses its existing bio and interest data for conversation starters. [Bumble profile badges](https://bumble.com/en/the-buzz/bumble-badges) · [Bumble dating intentions](https://support.bumble.com/hc/en-us/articles/30702563597597-Updating-your-dating-intentions) · [Hinge prompts](https://hinge.co/newsroom/prompt-feedback) · [Hinge profile visibility](https://help.hinge.co/hc/en-us/articles/36311196515731-Gender-and-Sexuality-on-Profiles)

Date-of-birth inputs follow the memorable-date pattern. The discovery age slider also accepts direct minimum and maximum values for precise and non-drag input. [USWDS memorable date](https://designsystem.digital.gov/components/memorable-date/) · [W3C dragging movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements)
