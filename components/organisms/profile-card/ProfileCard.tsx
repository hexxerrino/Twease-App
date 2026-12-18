import { Ionicons } from "@expo/vector-icons";
import {
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Animated,
  Dimensions,
  PanResponder,
  ScrollView,
  Text,
  View,
} from "react-native";

import type {
  DeckProfile,
  ProfileAnimation,
  Swipe,
} from "@/helpers/discovery";

import { styles } from "./styles";

const ACCENT_COLORS = ["#F7A6A6", "#A9C7EA", "#8FD8C5", "#D1B6E8", "#F0BE86"];
const SCREEN_WIDTH = Dimensions.get("window").width;
const SWIPE_THRESHOLD = Math.min(120, SCREEN_WIDTH * 0.3);
const OFFSCREEN_DISTANCE = SCREEN_WIDTH * 1.4;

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

function getInitialPosition(animation: ProfileAnimation) {
  const direction = animation?.type === "return"
    ? animation.direction
    : null;

  return {
    x: direction === "right"
      ? OFFSCREEN_DISTANCE
      : direction === "left"
        ? -OFFSCREEN_DISTANCE
        : 0,
    y: direction ? 20 : 0,
  };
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
  const [position] = useState(
    () => new Animated.ValueXY(getInitialPosition(profile.animation)),
  );

  useEffect(() => {
    if (!profile.animation) return;

    const animationState = profile.animation;

    const animation = animationState.type === "swipe"
      ? Animated.timing(position, {
          toValue: {
            x: animationState.direction === "right"
              ? OFFSCREEN_DISTANCE
              : -OFFSCREEN_DISTANCE,
            y: 20,
          },
          duration: 220,
          useNativeDriver: true,
        })
      : Animated.spring(position, {
          toValue: { x: 0, y: 0 },
          bounciness: 7,
          speed: 18,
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

  const panResponder = useMemo(() => PanResponder.create({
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
      if (gesture.dx > SWIPE_THRESHOLD) {
        onSwipeRequested?.("right");
      } else if (gesture.dx < -SWIPE_THRESHOLD) {
        onSwipeRequested?.("left");
      } else {
        Animated.spring(position, {
          toValue: { x: 0, y: 0 },
          friction: 5,
          useNativeDriver: true,
        }).start();
      }
    },
    onPanResponderTerminate: () => {
      Animated.spring(position, {
        toValue: { x: 0, y: 0 },
        friction: 5,
        useNativeDriver: true,
      }).start();
    },
  }), [
    onSwipeRequested,
    position,
    profile.animation,
    underlay,
  ]);

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ["-12deg", "0deg", "12deg"],
    extrapolate: "clamp",
  });
  const likeOpacity = position.x.interpolate({
    inputRange: [0, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const passOpacity = position.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  return (
    <Animated.View
      {...(underlay ? {} : panResponder.panHandlers)}
      pointerEvents={underlay ? "none" : "auto"}
      style={[
        styles.container,
        underlay && styles.underlayContainer,
        { transform: [...position.getTranslateTransform(), { rotate }] },
      ]}
    >
      <Animated.View
        style={[styles.decisionLabel, styles.likeLabel, { opacity: likeOpacity }]}
      >
        <Text style={styles.likeLabelText}>LIKE</Text>
      </Animated.View>
      <Animated.View
        style={[styles.decisionLabel, styles.passLabel, { opacity: passOpacity }]}
      >
        <Text style={styles.passLabelText}>PASS</Text>
      </Animated.View>
      <View style={[styles.card, underlay && styles.underlayCard]}>
        <View style={[styles.hero, { backgroundColor: getAccentColor(profile.id) }]}>
          <Text style={styles.initials}>{profile.name.slice(0, 1)}</Text>
          <Text style={styles.photoNote}>Photos coming later</Text>
        </View>
        <ScrollView style={styles.details} showsVerticalScrollIndicator={false}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{profile.name}, {profile.age}</Text>
            <Ionicons name="checkmark-circle" color="#4A90E2" size={21} />
          </View>
          {profile.location ? (
            <Text style={styles.detailLine}>
              <Ionicons name="location-outline" size={15} /> {profile.location}
            </Text>
          ) : null}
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
          {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}
          <View style={styles.tags}>
            {profile.interests.map((interest) => (
              <View key={interest} style={styles.tag}>
                <Text style={styles.tagText}>{interest}</Text>
              </View>
            ))}
          </View>
          {relationshipGoal ? <Text style={styles.goal}>{relationshipGoal}</Text> : null}
        </ScrollView>
      </View>
    </Animated.View>
  );
}
