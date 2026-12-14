/**
 * FieldClash Component
 *
 * One field of a hazard or mitigation form that the person and somebody
 * else both changed, after the form reopened on the newer version (#260).
 * It shows both values and who saved theirs, and asks which to keep. The
 * form will not save until each clash is chosen. The field below is
 * locked until then, and editable after the choice.
 *
 * Each value is drawn in a box of its own, so the exact words that would
 * be kept stand apart from the sentence round them, with each line as it
 * was typed, so the choice shows the text as it would be saved. When the newer save
 * was the person's own, such as from another tab, it says "you" rather
 * than their name.
 *
 * It holds no value of its own: the form passes both values as text to
 * show, and sets its field from the choice. Read-only, it shows both
 * values and allows no choice. A score's risk level is never
 * shown here; the form's own preview shows it once a choice is made
 * (TH-008).
 *
 * @example
 * <FieldClash
 *   label="Cause"
 *   mine="Batch review"
 *   theirs="Overnight batch review"
 *   by={commit}
 *   choice={null}
 *   onChoose={setChoice}
 * />
 */

import { Box, Stack } from "@mantine/core";

import type { SavedChange } from "@/api/types";
import BaseCard from "@/components/base-card/BaseCard";
import RadioField from "@/components/form/RadioField";
import { savedAt } from "@/components/markdown-editor/conflictEditing";
import { BodyText, BodyTextBold } from "@/components/typography";
import classes from "./FieldClash.module.css";

/** Which value the person keeps. */
export type ClashChoice = "mine" | "theirs";

export interface FieldClashProps {
  /** The field's label on the form, such as "Cause" */
  label: string;
  /** The person's own value, as text to show */
  mine: string;
  /** The newer version's value, as text to show */
  theirs: string;
  /** The save that last changed the field, or null where Turva could not say */
  by: SavedChange | null;
  /** The value chosen so far, or null before a choice */
  choice: ClashChoice | null;
  onChoose: (choice: ClashChoice) => void;
  /** Shown under the choice, such as when a save was tried before choosing */
  error?: string;
  /** No choice can be made, as when editing rights have gone */
  readOnly?: boolean;
}

function isClashChoice(value: string): value is ClashChoice {
  return value === "mine" || value === "theirs";
}

/** A value as the choice shows it: an empty one says so, rather than showing nothing. */
function shown(value: string): string {
  return value.trim() ? value : "Left blank";
}

/**
 * One value, in its own box, so it reads as the text kept and not as part
 * of a sentence. Its lines are kept, as the field and the record's page
 * keep them, so two lines never show as one.
 */
function Value({ value }: { value: string }) {
  return (
    <Box className={classes.value} data-testid="clash-value">
      <BodyText preserveLines>{shown(value)}</BodyText>
    </Box>
  );
}

/** What the clash says, for a save by somebody else or by the person themselves. */
function wording(by: SavedChange | null) {
  const when = by ? ` on ${savedAt(by)}` : "";

  if (by?.by_you) {
    return {
      readOnlyHeading: "you changed this in two places",
      mineLabel: "This form's version",
      theirsLabel: "The version you saved",
      keepMine: "Keep this form's version",
      keepTheirs: "Keep the version you saved",
      ask: `You changed this here, and you also saved a different change to it elsewhere${when}, after you opened this form. Choose one, then you can edit it in its box below.`,
      readOnly: `You saved a different change to it elsewhere${when}, after you opened this form. Editing is no longer available, so no choice can be made.`,
    };
  }

  const who = by?.author_name.trim() || "Somebody else";

  return {
    readOnlyHeading: "you both changed this",
    mineLabel: "Your version",
    theirsLabel: by ? `${who}'s version` : "The newer version",
    keepMine: "Keep your version",
    keepTheirs: by ? `Keep ${who}'s version` : "Keep the newer version",
    ask: `You changed this, and ${who} saved a change to it${when}, after you opened the form. Choose one, then you can edit it in its box below.`,
    readOnly: `${who} saved a change to it${when}, after you opened the form. Editing is no longer available, so no choice can be made.`,
  };
}

export default function FieldClash({
  label,
  mine,
  theirs,
  by,
  choice,
  onChoose,
  error,
  readOnly = false,
}: FieldClashProps) {
  const words = wording(by);

  // Read-only: both values as text, since a disabled choice dims them
  // below a readable contrast.
  if (readOnly) {
    return (
      <BaseCard>
        <Stack gap="xs">
          <BodyTextBold>
            {label}: {words.readOnlyHeading}
          </BodyTextBold>
          <BodyText>{words.readOnly}</BodyText>
          <BodyTextBold>{words.mineLabel}</BodyTextBold>
          <Value value={mine} />
          <BodyTextBold>{words.theirsLabel}</BodyTextBold>
          <Value value={theirs} />
        </Stack>
      </BaseCard>
    );
  }

  return (
    <BaseCard>
      <RadioField
        label={`${label}: choose which to keep`}
        description={words.ask}
        required
        value={choice}
        options={[
          { value: "mine", label: words.keepMine, detail: <Value value={mine} /> },
          { value: "theirs", label: words.keepTheirs, detail: <Value value={theirs} /> },
        ]}
        onChange={(next) => {
          if (isClashChoice(next)) onChoose(next);
        }}
        error={error}
      />
    </BaseCard>
  );
}
