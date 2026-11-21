import { View } from 'react-native';

import { Text } from '@/components';
import { radius, spacing, useTheme } from '@/theme';
import { parseLegalMarkdown, type MdInline } from '../markdown';

function Inline({ parts, size, color }: { parts: MdInline[]; size?: 'sm' | 'md'; color?: 'text' | 'textSecondary' }) {
  return (
    <Text size={size} color={color} selectable>
      {parts.map((p, i) =>
        p.bold ? (
          <Text key={i} size={size} weight="semibold">
            {p.text}
          </Text>
        ) : (
          p.text
        ),
      )}
    </Text>
  );
}

/** Renders the small Markdown subset used in /legal (headings, paragraphs, bullets, bold, quote). */
export function LegalMarkdown({ body }: { body: string }) {
  const { c } = useTheme();
  const blocks = parseLegalMarkdown(body);
  return (
    <View style={{ gap: spacing.md }}>
      {blocks.map((b, i) => {
        if (b.kind === 'h1')
          return (
            <Text key={i} size="xl" weight="bold">
              {b.text}
            </Text>
          );
        if (b.kind === 'h2' || b.kind === 'h3')
          return (
            <Text key={i} size={b.kind === 'h2' ? 'lg' : 'md'} weight="semibold" style={{ marginTop: spacing.sm }}>
              {b.text}
            </Text>
          );
        if (b.kind === 'quote')
          return (
            <View key={i} style={{ backgroundColor: c.dangerSoft, borderRadius: radius.sm, padding: spacing.md }}>
              <Inline parts={b.parts} size="sm" />
            </View>
          );
        if (b.kind === 'list')
          return (
            <View key={i} style={{ gap: spacing.xs }}>
              {b.items.map((it, j) => (
                <View key={j} style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <Text color="textSecondary">•</Text>
                  <View style={{ flex: 1 }}>
                    <Inline parts={it} />
                  </View>
                </View>
              ))}
            </View>
          );
        return b.kind === 'p' ? <Inline key={i} parts={b.parts} /> : null;
      })}
    </View>
  );
}
