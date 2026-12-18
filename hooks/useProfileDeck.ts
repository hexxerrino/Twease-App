import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  type DeckProfile,
  fetchProfiles,
  LimitReachedError,
  type Profile,
  type ProfileAnimation,
  sendSwipes,
  type Swipe,
} from "@/helpers/discovery";
import { LIKES, MATCHES, queryClient } from "@/lib/query-client";

const TARGET = 10;
const MAX_FETCH = 10;
const INITIAL_FETCH_SIZE = 2;
const COOLDOWN_MS = 3_000;

type SwipeResult =
  | { type: "ok"; matched: boolean }
  | { type: "limit"; resetsInSeconds: number }
  | { type: "error" };

interface DeckItem {
  animation: ProfileAnimation;
  profile: Profile;
  seq: number;
}

interface PendingSwipe {
  swipe: Swipe;
  item: DeckItem;
  result?: SwipeResult;
}

export function useProfileDeck() {
  const [deckState, setDeckState] = useState<DeckItem[]>([]);
  const [ended, setEnded] = useState(false);
  const [fetchError, setFetchError] = useState<unknown>(null);
  const [limitMessage, setLimitMessage] = useState<{ resetsAt: number } | null>(
    null,
  );

  const deck = useRef<DeckItem[]>([]);
  const unresolved = useRef<PendingSwipe[]>([]);
  const failed = useRef(new Set<string>());
  const retried = useRef(new Set<string>());

  const fetching = useRef(false);
  const exhausted = useRef(false);
  const failedAt = useRef(0);
  const mounted = useRef(true);
  const nextSequence = useRef(0);
  const limitUntil = useRef(0);

  const setDeck = useCallback((nextDeck: DeckItem[]) => {
    deck.current = nextDeck;

    if (mounted.current) setDeckState(nextDeck);
  }, []);

  const currentItem = deckState[0] ?? null;
  const nextItem = deckState[1] ?? null;
  const profile = useMemo<DeckProfile | null>(() => (
    currentItem
      ? {
          ...currentItem.profile,
          animation: currentItem.animation,
        }
      : null
  ), [currentItem]);
  const nextProfile = useMemo<DeckProfile | null>(() => (
    nextItem
      ? {
          ...nextItem.profile,
          animation: nextItem.animation,
        }
      : null
  ), [nextItem]);

  const initSwipe = useCallback(
    (direction: Swipe["direction"]) => {
      const current = deck.current[0];
      if (!current || current.animation !== null) return;

      setDeck([
        { ...current, animation: { type: "swipe", direction } },
        ...deck.current.slice(1),
      ]);
    },
    [setDeck],
  );

  const fill = useCallback(async () => {
    if (fetching.current || exhausted.current) return;
    if (deck.current.length > 0 && Date.now() - failedAt.current < COOLDOWN_MS)
      return;

    fetching.current = true;

    try {
      while (
        Math.max(deck.current.length - 1, 0) < TARGET &&
        !exhausted.current
      ) {
        const queuedCount = Math.max(deck.current.length - 1, 0);
        const limit =
          deck.current.length === 0
            ? INITIAL_FETCH_SIZE
            : Math.min(queuedCount + 1, MAX_FETCH);
        const excludeIds = [
          ...deck.current.map((item) => item.profile.id),
          ...unresolved.current.map((entry) => entry.item.profile.id),
          ...failed.current,
        ];
        const fresh = await fetchProfiles({ limit, excludeIds });
        if (!mounted.current) return;

        if (fresh.length === 0) {
          exhausted.current = true;

          if (deck.current.length === 0) setEnded(true);
          break;
        }

        const freshItems = fresh.map((freshProfile) => ({
          animation: null,
          profile: freshProfile,
          seq: nextSequence.current++,
        }));
        const updatedDeck = [...deck.current, ...freshItems];

        if (deck.current.length <= 1) {
          setDeck(updatedDeck);
        } else {
          deck.current = updatedDeck;
        }

        setFetchError(null);
      }
    } catch (error) {
      failedAt.current = Date.now();

      if (mounted.current) setFetchError(error);
    } finally {
      fetching.current = false;
    }
  }, [setDeck]);

  const handle = useCallback(
    (entry: PendingSwipe, result: SwipeResult) => {
      if (result.type === "ok") {
        if (result.matched) {
          void queryClient.invalidateQueries({ queryKey: MATCHES });
          void queryClient.invalidateQueries({ queryKey: LIKES });
        }

        return;
      }

      if (result.type === "limit") {
        const returnedItem: DeckItem = {
          ...entry.item,
          animation: { type: "return", direction: entry.swipe.direction },
        };
        const restoredDeck = [...deck.current, returnedItem].sort(
          (first, second) => first.seq - second.seq,
        );

        setDeck(restoredDeck);

        if (mounted.current) {
          setEnded(false);
        }

        const now = Date.now();
        if (limitUntil.current <= now) {
          limitUntil.current = now + result.resetsInSeconds * 1_000;

          if (mounted.current) {
            setLimitMessage({ resetsAt: limitUntil.current });
          }
        }

        return;
      }

      if (retried.current.has(entry.item.profile.id)) {
        failed.current.add(entry.item.profile.id);

        return;
      }

      retried.current.add(entry.item.profile.id);
      setDeck([
        ...deck.current,
        {
          animation: null,
          profile: entry.item.profile,
          seq: nextSequence.current++,
        },
      ]);

      if (mounted.current) {
        setEnded(false);
      }
    },
    [setDeck],
  );

  const submit = useCallback(
    async (entry: PendingSwipe) => {
      unresolved.current.push(entry);

      let result: SwipeResult;

      try {
        const matched = await sendSwipes([entry.swipe]);

        result = { type: "ok", matched };
      } catch (error) {
        result =
          error instanceof LimitReachedError
            ? { type: "limit", resetsInSeconds: error.resetsInSeconds }
            : { type: "error" };
      }

      if (unresolved.current[0] !== entry) {
        entry.result = result;

        return;
      }

      unresolved.current.shift();
      handle(entry, result);

      while (unresolved.current[0]?.result) {
        const next = unresolved.current.shift()!;

        handle(next, next.result!);
      }
    },
    [handle],
  );

  useEffect(() => {
    mounted.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fill();

    return () => {
      mounted.current = false;
    };
  }, [fill]);

  const completeSwipe = useCallback(
    (profileId: string, direction: Swipe["direction"]) => {
      const itemIndex = deck.current.findIndex(
        (item) => item.profile.id === profileId,
      );
      const swipedItem = deck.current[itemIndex];

      if (itemIndex !== 0) {
        const updatedDeck = [...deck.current];

        updatedDeck[itemIndex] = {
          ...swipedItem,
          animation: { type: "return", direction },
        };
        setDeck(updatedDeck);

        return;
      }

      const now = Date.now();
      if (direction === "right" && limitUntil.current > now) {
        setLimitMessage({ resetsAt: limitUntil.current });
        setDeck([
          { ...swipedItem, animation: { type: "return", direction } },
          ...deck.current.slice(1),
        ]);

        return;
      }

      const pending: PendingSwipe = {
        item: { ...swipedItem, animation: null },
        swipe: {
          profileId: swipedItem.profile.id,
          direction,
        },
      };

      void submit(pending);

      setDeck(deck.current.slice(1));

      if (deck.current.length === 0 && exhausted.current) setEnded(true);

      void fill();
    },
    [fill, setDeck, submit],
  );
  const dismissLimit = useCallback(() => {
    setLimitMessage(null);
  }, []);
  const clearProfileAnimation = useCallback(
    (profileId: string, expectedAnimation: Exclude<ProfileAnimation, null>) => {
      const itemIndex = deck.current.findIndex(
        (item) => item.profile.id === profileId,
      );
      if (itemIndex < 0) return;

      const currentAnimation = deck.current[itemIndex].animation;
      if (
        !currentAnimation ||
        currentAnimation.type !== expectedAnimation.type ||
        currentAnimation.direction !== expectedAnimation.direction
      ) {
        return;
      }

      const updatedDeck = [...deck.current];

      updatedDeck[itemIndex] = {
        ...updatedDeck[itemIndex],
        animation: null,
      };
      setDeck(updatedDeck);
    },
    [setDeck],
  );
  const finishProfileAnimation = useCallback(
    (profileId: string, animation: Exclude<ProfileAnimation, null>) => {
      if (animation.type === "swipe") {
        completeSwipe(profileId, animation.direction);

        return;
      }

      clearProfileAnimation(profileId, animation);
    },
    [clearProfileAnimation, completeSwipe],
  );

  return {
    profile,
    nextProfile,
    initSwipe,
    isLoading: !profile && !ended && !fetchError,
    isEnd: !profile && ended,
    error: profile ? null : fetchError,
    retryFetch: fill,
    limitMessage,
    dismissLimit,
    finishProfileAnimation,
    cancelProfileAnimation: clearProfileAnimation,
  };
}
