import { Ionicons } from "@expo/vector-icons";
import { Link, usePathname } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";

import { PageArtwork } from "@/components/atoms/page-artwork/PageArtwork";
import { palette, paperStyles } from "@/components/palette";
import { useInboxBadge } from "@/hooks/useInboxBadge";

import { styles } from "./styles";

const destinations = [
  { href: "/", label: "Discover", icon: "compass-outline", note: styles.discoverNote },
  { href: "/chats", label: "Chats", icon: "chatbubbles-outline", note: styles.chatsNote },
  { href: "/profile-edit", label: "Update profile", icon: "person-outline", note: styles.profileNote },
  { href: "/preferences", label: "Preferences", icon: "options-outline", note: styles.preferencesNote },
] as const;

export function DesktopBoardMenu() {
  const pathname = usePathname();
  const onHomeTab = pathname === "/" || pathname === "/chats";
  const activeHref = pathname === "/conversation" ? "/chats" : pathname;
  const unread = useInboxBadge(true);

  return (
    <View style={styles.sidebar}>
      <PageArtwork artwork="marbled" />
      <ScrollView
        role="navigation"
        accessibilityLabel="Main navigation"
        contentContainerStyle={styles.content}
      >
        <View style={styles.brand}>
          <View aria-hidden style={styles.brandMark}>
            <Ionicons name="heart-outline" size={23} color={palette.field} />
          </View>
          <Text style={styles.wordmark}>Twease</Text>
        </View>
        <View style={styles.notes}>
          {destinations.map(({ href, label, icon, note }) => {
            const active = activeHref === href;
            const badge = href === "/chats" ? unread : 0;

            return (
              <Link
                key={href}
                href={href}
                dismissTo={!onHomeTab}
                asChild
                style={[paperStyles.sheet, styles.note, note, active && styles.activeNote]}
              >
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={badge ? `${label}, ${badge} unread` : label}
                  aria-current={active ? "page" : undefined}
                >
                  <View aria-hidden style={[styles.pin, active && styles.activePin]} />
                  <Ionicons aria-hidden name={icon} size={21} color={active ? palette.red : palette.blue} />
                  <Text style={[styles.label, active && styles.activeLabel]}>{label}</Text>
                  {badge ? (
                    <View aria-hidden style={styles.badge}>
                      <Text style={styles.badgeText}>{badge > 99 ? "99+" : badge}</Text>
                    </View>
                  ) : null}
                </Pressable>
              </Link>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
