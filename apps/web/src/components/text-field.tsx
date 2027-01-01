import { type ComponentProps, useId } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "./ui/field.tsx";
import { Input } from "./ui/input.tsx";

interface TextFieldProps extends Omit<ComponentProps<typeof Input>, "id"> {
  label: string;
  /** What to enter and in which format, read with the label. */
  hint?: string;
  /** What is wrong and how to fix it. Both are required: an error without a fix helps nobody. */
  error?: { message: string; fix: string } | undefined;
}

/** A labelled input whose hint and error are linked to it for screen readers. */
export function TextField({ label, hint, error, ...inputProps }: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(" ");

  return (
    <Field data-invalid={error !== undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {hint && <FieldDescription id={hintId}>{hint}</FieldDescription>}
      <Input
        {...inputProps}
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={describedBy || undefined}
      />
      {error && (
        <FieldError id={errorId}>
          Error: {error.message} {error.fix}
        </FieldError>
      )}
    </Field>
  );
}
