import { Ionicons } from "@expo/vector-icons";
import {
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
} from "react";
import {
  Animated,
  Easing,
  PanResponder,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { palette, paperStyles } from "@/components/palette";

import type {
  DeckProfile,
  ProfileAnimation,
  Swipe,
} from "@/helpers/discovery";

import { styles } from "./styles";
import { CrumpledPaper, PaperCreases, SwipeCheck } from "./SwipeArtwork";

const ACCENT_COLORS = [palette.redWash, palette.blueWash, "#E4DDC1", "#ECD2AA"];
type Direction = Swipe["direction"];

function getAccentColor(id: string): string {
  const index = [...id].reduce((total, character) => total + character.charCodeAt(0), 0);

  return ACCENT_COLORS[index % ACCENT_COLORS.length];
}

function formatRelationshipGoal(value: string | null): string | null {
  if (!value) return null;

  const labels: Record<string, string> = {
    "long-term": "Looking for a long-term relationship",
    "short-term-open-long": "Short-term, open to something lasting",
    friendship: "Looking for friendship",
    "figuring-out": "Still figuring it out",
  };

  return labels[value] ?? value;
}

function getExitPosition(direction: Direction, distance: number) {
  return { x: direction === "right" ? distance : -distance, y: 20 };
}

interface ProfileCardProps {
  onAnimationCancelled?: (
    profileId: string,
    animation: Exclude<ProfileAnimation, null>,
  ) => void;
  onAnimationFinished?: (
    profileId: string,
    animation: Exclude<ProfileAnimation, null>,
  ) => void;
  onSwipeRequested?: (direction: Direction) => void;
  profile: DeckProfile;
  underlay?: boolean;
}

export function ProfileCard({
  onAnimationCancelled,
  onAnimationFinished,
  onSwipeRequested,
  profile,
  underlay = false,
}: ProfileCardProps) {
  const relationshipGoal = formatRelationshipGoal(profile.relationshipGoal);
  const { width } = useWindowDimensions();
  const swipeThreshold = Math.max(1, Math.min(120, width * 0.3));
  const exitDistance = Math.max(swipeThreshold + 1, width * 1.4);
  const [position] = useState(() => new Animated.ValueXY(
    profile.animation?.type === "return"
      ? getExitPosition(profile.animation.direction, exitDistance)
      : { x: 0, y: 0 },
  ));

  const exitPosition = useEffectEvent((direction: Direction) => getExitPosition(direction, exitDistance));

  useEffect(() => {
    if (!profile.animation) return;

    const animationState = profile.animation;
    const returning = animationState.type === "return";
    const target = exitPosition(animationState.direction);
    if (returning) position.setValue(target);

    const animation = Animated.timing(position, {
      toValue: returning ? { x: 0, y: 0 } : target,
      duration: returning ? 470 : 330,
      easing: returning ? Easing.out(Easing.quad) : Easing.in(Easing.quad),
      useNativeDriver: true,
    });

    animation.start(({ finished }) => {
      if (finished) {
        onAnimationFinished?.(profile.id, animationState);
      } else {
        position.setValue({ x: 0, y: 0 });
        onAnimationCancelled?.(profile.id, animationState);
      }
    });

    return () => animation.stop();
  }, [
    onAnimationCancelled,
    onAnimationFinished,
    position,
    profile.animation,
    profile.id,
  ]);

  const panResponder = useMemo(() => {
    function resetDrag() {
      Animated.spring(position, {
        toValue: { x: 0, y: 0 },
        friction: 6,
        overshootClamping: true,
        useNativeDriver: true,
      }).start();
    }

    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => (
        !underlay
        && profile.animation === null
        && Math.abs(gesture.dx) > 8
        && Math.abs(gesture.dx) > Math.abs(gesture.dy)
      ),
      onPanResponderMove: Animated.event(
        [null, { dx: position.x, dy: position.y }],
        { useNativeDriver: false },
      ),
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx > swipeThreshold) {
          onSwipeRequested?.("right");
        } else if (gesture.dx < -swipeThreshold) {
          onSwipeRequested?.("left");
        } else {
          resetDrag();
        }
      },
      onPanResponderTerminate: resetDrag,
    });
  }, [onSwipeRequested, position, profile.animation, swipeThreshold, underlay]);

  // Position drives both the card and the artwork, so dragging back or restoring a card reverses the effect.
  const translateX = position.x.interpolate({
    inputRange: [-exitDistance, -swipeThreshold, 0, swipeThreshold, exitDistance],
    outputRange: [-exitDistance, -swipeThreshold * 0.51, 0, swipeThreshold * 0.51, exitDistance],
  });
  const rotate = position.x.interpolate({
    inputRange: [-swipeThreshold, 0, swipeThreshold],
    outputRange: ["-9deg", "0deg", "7deg"],
    extrapolate: "clamp",
  });
  const checkProgress = position.x.interpolate({
    inputRange: [0, swipeThreshold],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const crushProgress = position.x.interpolate({
    inputRange: [-swipeThreshold, 0],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });
  const sheetOpacity = crushProgress.interpolate({
    inputRange: [0, 0.7, 0.96],
    outputRange: [1, 1, 0],
    extrapolate: "clamp",
  });
  const contentOpacity = crushProgress.interpolate({
    inputRange: [0, 0.24, 0.8],
    outputRange: [1, 1, 0],
    extrapolate: "clamp",
  });
  const scaleX = crushProgress.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [1, 0.67, 0.26],
  });
  const scaleY = crushProgress.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [1, 0.52, 0.15],
  });
  const skew = crushProgress.interpolate({
    inputRange: [0, 0.62, 1],
    outputRange: ["0deg", "-10deg", "-5deg"],
  });

  return (
    <Animated.View
      {...(underlay ? {} : panResponder.panHandlers)}
      accessibilityElementsHidden={underlay}
      importantForAccessibility={underlay ? "no-hide-descendants" : "auto"}
      aria-hidden={underlay || undefined}
      pointerEvents={underlay ? "none" : "auto"}
      style={[
        styles.container,
        underlay && styles.underlayContainer,
        { transform: [{ translateX }, { translateY: position.y }, { rotate }] },
      ]}
    >
      <Animated.View style={[styles.sheet, { opacity: sheetOpacity, transform: [{ scaleX }, { scaleY }, { skewX: skew }] }]}>
        {!underlay ? <View pointerEvents="none" style={[paperStyles.tape, styles.tape]} /> : null}
        <View style={[paperStyles.sheet, styles.card, underlay && styles.underlayCard]}>
          <Animated.ScrollView style={{ opacity: contentOpacity }} contentContainerStyle={styles.details}>
            <View
              aria-hidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.hero, { backgroundColor: getAccentColor(profile.id) }]}
            >
              <View style={styles.paint} />
              <View style={styles.photoCorner} />
              <View style={[styles.photoCorner, styles.bottomCorner]} />
              <Text style={styles.initials}>{[...profile.name.trim()][0]?.toLocaleUpperCase()}</Text>
              <View style={styles.postmark}>
                <Ionicons name="heart-outline" size={27} color={palette.red} />
              </View>
              <View style={styles.postmarkLines}>
                <View style={styles.postmarkLine} />
                <View style={styles.postmarkLine} />
                <View style={styles.postmarkLine} />
              </View>
            </View>
            <Text accessibilityRole="header" style={styles.name}>{profile.name}, {profile.age}</Text>
            {profile.location ? (
              <Text style={styles.detailLine}>
                <Ionicons name="location-outline" size={15} /> {profile.location}
              </Text>
            ) : null}
            {relationshipGoal ? (
              <View style={styles.goal}>
                <Ionicons name="heart-outline" color={palette.red} size={16} />
                <Text style={styles.goalText}>{relationshipGoal}</Text>
              </View>
            ) : null}
            {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}
            {profile.interests.length ? (
              <View style={styles.tags}>
                {profile.interests.map((interest) => (
                  <View key={interest} style={styles.tag}>
                    <Text style={styles.tagText}>{interest}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            {profile.occupation || profile.education || profile.heightCm ? (
              <View style={styles.basics}>
                {profile.occupation ? (
                  <Text style={styles.detailLine}>
                    <Ionicons name="briefcase-outline" size={15} /> {profile.occupation}
                  </Text>
                ) : null}
                {profile.education ? (
                  <Text style={styles.detailLine}>
                    <Ionicons name="school-outline" size={15} /> {profile.education}
                  </Text>
                ) : null}
                {profile.heightCm ? (
                  <Text style={styles.detailLine}>
                    <Ionicons name="resize-outline" size={15} /> {profile.heightCm} cm
                  </Text>
                ) : null}
              </View>
            ) : null}
          </Animated.ScrollView>
          {!underlay ? <PaperCreases progress={crushProgress} /> : null}
        </View>
      </Animated.View>
      {!underlay ? (
        <>
          <CrumpledPaper progress={crushProgress} />
          <SwipeCheck progress={checkProgress} />
        </>
      ) : null}
    </Animated.View>
  );
}
