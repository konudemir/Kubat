import { useState } from "react";
import { View } from "react-native";

import {
  Card,
  Divider,
  Icon,
  Label,
  Num,
  PressableScale,
  Text,
} from "@/components";
import { t } from "@/lib/i18n";
import { groupNumber } from "@/lib/units";
import { icon, radius, spacing, useTheme, type ColorTokens } from "@/theme";
import type { BurnSummary } from "../logic/calc";

const round10 = (n: number) => Math.round(n / 10) * 10;

/** The estimate: active calories with a likely range, a split bar and the whole day. */
export function ResultCard({ s }: { s: BurnSummary }) {
  const { c } = useTheme();
  const parts: {
    key: string;
    label: string;
    value: number;
    color: keyof ColorTokens;
  }[] = [
    { key: "steps", label: t("Steps"), value: s.steps.net, color: "water" },
    {
      key: "workouts",
      label: t("Logged workouts"),
      value: s.workouts,
      color: "workouts",
    },
    {
      key: "activities",
      label: t("Other activities"),
      value: s.activities,
      color: "calories",
    },
  ];
  const shown = parts.filter((p) => p.value > 0.5);
  return (
    <Card tone="calories" outlined style={{ gap: spacing.md }}>
      <Label>{t("Burned through movement")}</Label>
      <Num value={`≈ ${groupNumber(s.active)}`} unit="kcal" size="display" />
      <Text size="sm" color="textSecondary">
        {s.active > 0 && s.high - s.low < 1
          ? t("All of it comes from the calories you entered from your watch.")
          : s.active > 0
            ? t(
                "Most likely between {low} and {high} kcal, on top of what your body burns at rest.",
                {
                  low: groupNumber(round10(s.low)),
                  high: groupNumber(round10(s.high)),
                },
              )
            : t("Add your steps or an activity to see an estimate.")}
      </Text>
      {shown.length ? (
        <>
          <View
            accessibilityRole="image"
            accessibilityLabel={shown
              .map((p) => `${p.label} ${groupNumber(p.value)} kcal`)
              .join(", ")}
            style={{
              flexDirection: "row",
              height: spacing.sm,
              borderRadius: radius.pill,
              overflow: "hidden",
              gap: 2,
            }}
          >
            {shown.map((p) => (
              <View
                key={p.key}
                style={{ flex: p.value, backgroundColor: c[p.color] }}
              />
            ))}
          </View>
          <View style={{ gap: spacing.xs }}>
            {shown.map((p) => (
              <View
                key={p.key}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.sm,
                }}
              >
                <View
                  style={{
                    width: spacing.sm,
                    height: spacing.sm,
                    borderRadius: radius.pill,
                    backgroundColor: c[p.color],
                  }}
                />
                <Text size="sm" style={{ flex: 1 }}>
                  {p.label}
                </Text>
                <Text
                  size="sm"
                  weight="semibold"
                >{`${groupNumber(p.value)} kcal`}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
      <Divider />
      <Label>{t("Your whole day")}</Label>
      <Row label={t("Resting (keeping you alive)")} value={s.bmr} />
      <Row label={t("Movement")} value={s.active} />
      <Row label={t("Digesting food (about 10 %)")} value={s.digestion} />
      <View
        style={{
          flexDirection: "row",
          alignItems: "baseline",
          gap: spacing.md,
        }}
      >
        <Text weight="semibold" style={{ flex: 1 }}>
          {t("Total for the day")}
        </Text>
        <Num value={`≈ ${groupNumber(round10(s.day))}`} unit="kcal" size="lg" />
      </View>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flexDirection: "row", gap: spacing.md }}>
      <Text size="sm" color="textSecondary" style={{ flex: 1 }}>
        {label}
      </Text>
      <Text size="sm" weight="medium">{`${groupNumber(value)} kcal`}</Text>
    </View>
  );
}

/** Plain-language method + the "nothing is saved" promise. */
export function HowItWorksCard() {
  const [open, setOpen] = useState(false);
  const points = [
    t(
      "Resting burn uses the Mifflin-St Jeor formula with your sex, age, height and weight.",
    ),
    t(
      "Each activity has a MET value from the Compendium of Physical Activities: how many times harder than resting it is. The extra on top of resting is counted for your weight and minutes.",
    ),
    t(
      "With a distance, walking and running use the ACSM equations for your speed; cycling uses speed bands.",
    ),
    t(
      "Workouts logged in Kubat are counted set by set: the muscle mass each exercise uses (legs and back cost most, abs and arms least), its reps or time, the recovery between sets and the extra burn after training.",
    ),
    t(
      "With an average heart rate, the Keytel formula is used instead, which also looks at your age and sex.",
    ),
    t(
      "Steps become distance with a stride from your height, then walking calories at the pace you picked.",
    ),
    t(
      "Typed a pace or speed? It works like a distance. Calories from your watch are used as they are, without a range.",
    ),
    t(
      "Real burn can differ by 20 % or more from person to person, so treat this as a ballpark.",
    ),
  ];
  return (
    <Card style={{ gap: spacing.sm }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}
      >
        <Icon name="info" size={icon.md} tone="textSecondary" />
        <Text weight="semibold" style={{ flex: 1 }}>
          {t("How this is calculated")}
        </Text>
        <Icon
          name={open ? "chevron-up" : "chevron-down"}
          size={icon.sm}
          tone="textMuted"
        />
      </PressableScale>
      {open
        ? points.map((p, i) => (
            <View key={i} style={{ flexDirection: "row", gap: spacing.sm }}>
              <Icon name="arrow-right" size={icon.sm} tone="textSecondary" />
              <Text size="sm" style={{ flex: 1 }}>
                {p}
              </Text>
            </View>
          ))
        : null}
      <Text size="xs" color="textSecondary">
        {t(
          "This page is a helper only. Nothing here is saved, and your goals, targets and maintenance estimate stay the same.",
        )}
      </Text>
    </Card>
  );
}
