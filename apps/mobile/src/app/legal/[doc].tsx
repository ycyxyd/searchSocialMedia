import { Stack, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import { legalDocs, type LegalDocId } from "../../legal/content";
import { parseMarkdown } from "../../lib/markdown";
import { Body, Screen, usePalette } from "../../ui/kit";

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <Text key={i} style={{ fontWeight: "700" }}>
            {part.slice(2, -2)}
          </Text>
        ) : (
          part
        ),
      )}
    </>
  );
}

export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const p = usePalette();
  const text = doc && doc in legalDocs ? legalDocs[doc as LegalDocId] : "";
  const blocks = parseMarkdown(text);
  const title = blocks.find((b) => b.kind === "h1");

  return (
    <Screen>
      <Stack.Screen options={{ title: title && "text" in title ? title.text : "" }} />
      {blocks.map((b, i) => {
        if (b.kind === "hr") return <View key={i} style={{ height: 1, backgroundColor: p.border }} />;
        if (b.kind === "h1") return null;
        if (b.kind === "h2")
          return (
            <Text key={i} style={{ color: p.text, fontSize: 18, fontWeight: "600", marginTop: 8 }}>
              {b.text}
            </Text>
          );
        if (b.kind === "code")
          return (
            <Text key={i} selectable style={{ color: p.muted, fontSize: 11, fontFamily: "monospace" }}>
              {b.text}
            </Text>
          );
        return (
          <Body key={i} selectable>
            {b.kind === "li" ? "•  " : ""}
            <Inline text={b.text} />
          </Body>
        );
      })}
    </Screen>
  );
}
