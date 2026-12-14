/**
 * useClashChoices Hook
 *
 * Which version the person keeps for each field of a reopened hazard or
 * mitigation form that they and somebody else both changed (#260). The
 * hazard form and the mitigation form share it, so both behave the same.
 *
 * - **A field is locked until its clash is chosen.** Typing into it first
 *   would be lost when a choice put that version in the box, so the box
 *   stays read-only until then, as the document editor's `ClashPart` allows
 *   no editing before a decision.
 * - **Changing the choice after an edit asks first**, since it would put
 *   the other version in the box over what the person typed. Choosing
 *   again without an edit needs no question.
 *
 * It holds the choices and the question only. The form keeps the values,
 * and `choose` hands back the chosen version through the form's own
 * setter.
 *
 * @example
 * const clashes = useClashChoices<HazardFormField>(settlements);
 * <TextAreaField readOnly={readOnly || clashes.locked("cause")} />
 * {clashes.question}
 */

import { useState, type ReactNode } from "react";

import ConfirmModal from "@/components/confirm-modal/ConfirmModal";
import { IconAlertTriangle } from "@/components/icons/appIcons";
import { same } from "@/lib/safety";
import type { ClashChoice } from "./FieldClash";

/** The two versions of one field both people changed. */
export interface ClashSides<V> {
  mine: V;
  theirs: V;
}

/** A field's settlement, as far as this hook needs it. */
interface SettledField<F extends string> {
  field: F;
  kind: "theirs" | "clash";
}

/** A change of choice waiting for the person to say it may replace their edit. */
interface Pending {
  label: string;
  apply: () => void;
}

export interface ClashChoices<F extends string> {
  /** The version chosen for each clash so far */
  choices: Partial<Record<F, ClashChoice>>;
  /** Whether a field waits for its clash to be chosen, and so may not be typed in */
  locked: (field: F) => boolean;
  /**
   * Choose a version for a field: puts it in the box through `set`, or,
   * when the box holds an edit of the version chosen before, asks first.
   */
  choose: <V>(
    field: F,
    label: string,
    choice: ClashChoice,
    sides: ClashSides<V>,
    current: V,
    set: (value: V) => void,
  ) => void;
  /** The question asked before an edit is replaced, for the form to render */
  question: ReactNode;
}

export function useClashChoices<F extends string>(
  settlements: readonly SettledField<F>[],
): ClashChoices<F> {
  const [choices, setChoices] = useState<Partial<Record<F, ClashChoice>>>({});
  const [pending, setPending] = useState<Pending | null>(null);

  function locked(field: F): boolean {
    return (
      settlements.some((each) => each.field === field && each.kind === "clash") &&
      !choices[field]
    );
  }

  function choose<V>(
    field: F,
    label: string,
    choice: ClashChoice,
    sides: ClashSides<V>,
    current: V,
    set: (value: V) => void,
  ) {
    const before = choices[field];
    if (before === choice) return;

    const apply = () => {
      setChoices((all) => ({ ...all, [field]: choice }));
      set(choice === "mine" ? sides.mine : sides.theirs);
    };
    // An edit is the box differing from the version chosen before.
    const edited = before !== undefined && !same(current, sides[before]);

    if (edited) {
      setPending({ label, apply });
      return;
    }

    apply();
  }

  const question = (
    <ConfirmModal
      opened={pending !== null}
      onClose={() => setPending(null)}
      onAccept={() => pending?.apply()}
      title="Replace your edit?"
      acceptLabel="Replace my edit"
      cancelLabel="Keep my edit"
      icon={<IconAlertTriangle />}
    >
      {pending
        ? `You edited ${pending.label} after choosing a version. Choosing the other version puts it in the box in place of your edit.`
        : ""}
    </ConfirmModal>
  );

  return { choices, locked, choose, question };
}
