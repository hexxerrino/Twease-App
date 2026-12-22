import { Animated, View } from "react-native";

import { swipeStyles as styles } from "./swipe-styles";

interface ArtworkProps {
  progress: Animated.AnimatedInterpolation<number>;
}

export function SwipeCheck({ progress }: ArtworkProps) {
  const shortStroke = progress.interpolate({
    inputRange: [0, 0.34],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const longStroke = progress.interpolate({
    inputRange: [0.34, 1],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  return (
    <View pointerEvents="none" style={styles.center} aria-hidden importantForAccessibility="no-hide-descendants">
      <View style={styles.check}>
        <View style={[styles.strokeAngle, styles.shortAngle]}>
          <Animated.View style={[styles.stroke, { transform: [{ scaleX: shortStroke }] }]} />
        </View>
        <View style={[styles.strokeAngle, styles.longAngle]}>
          <Animated.View style={[styles.stroke, { transform: [{ scaleX: longStroke }] }]} />
        </View>
      </View>
    </View>
  );
}

export function PaperCreases({ progress }: ArtworkProps) {
  const firstFold = progress.interpolate({
    inputRange: [0.12, 0.7],
    outputRange: [0, 0.7],
    extrapolate: "clamp",
  });
  const secondFold = progress.interpolate({
    inputRange: [0.37, 0.86],
    outputRange: [0, 0.77],
    extrapolate: "clamp",
  });

  return (
    <View pointerEvents="none" style={styles.center} aria-hidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.firstCrease, { opacity: firstFold }]} />
      <Animated.View style={[styles.secondCrease, { opacity: secondFold }]} />
      <Animated.View style={[styles.thirdCrease, { opacity: secondFold }]} />
    </View>
  );
}

export function CrumpledPaper({ progress }: ArtworkProps) {
  const opacity = progress.interpolate({
    inputRange: [0.67, 1],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const scale = progress.interpolate({
    inputRange: [0, 0.67, 1],
    outputRange: [1.32, 1.32, 1],
  });
  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["7deg", "-18deg"],
  });

  return (
    <View pointerEvents="none" style={styles.center} aria-hidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.scrap, { opacity, transform: [{ rotate }, { scale }] }]}>
        <View style={styles.scrapShadow} />
        <View style={[styles.facet, styles.backFacet]} />
        <View style={[styles.facet, styles.topFacet]} />
        <View style={[styles.facet, styles.leftFacet]} />
        <View style={[styles.facet, styles.rightFacet]} />
        <View style={[styles.facet, styles.lowerFacet]} />
        <View style={[styles.facet, styles.frontFacet]} />
        <View style={[styles.facet, styles.creaseFacet]} />
      </Animated.View>
    </View>
  );
}
