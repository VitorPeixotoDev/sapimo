"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const FLOW_FIELD_CLASS = "nodrag nopan nokey nowheel";

function normalizeNFC(value: string) {
  return value.normalize("NFC");
}

function stopFlowKeys(
  event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
) {
  event.stopPropagation();
}

function useComposedValue(
  value: string,
  onCommit: ((value: string) => void) | undefined,
) {
  const [draft, setDraft] = useState(value);
  const composingRef = useRef(false);
  const focusedRef = useRef(false);
  const valueRef = useRef(value);
  const onCommitRef = useRef(onCommit);

  valueRef.current = value;
  onCommitRef.current = onCommit;

  useEffect(() => {
    if (focusedRef.current || composingRef.current) return;
    setDraft(value);
  }, [value]);

  function commit(next: string) {
    const normalized = normalizeNFC(next);
    setDraft(normalized);
    onCommitRef.current?.(normalized);
  }

  return {
    value: draft,
    onFocus: () => {
      focusedRef.current = true;
    },
    onBlur: (
      event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
      composingRef.current = false;
      focusedRef.current = false;
      commit(event.currentTarget.value);
    },
    onCompositionStart: () => {
      composingRef.current = true;
    },
    onCompositionEnd: (
      event: React.CompositionEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
      composingRef.current = false;
      setDraft(normalizeNFC(event.currentTarget.value));
    },
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
      setDraft(event.currentTarget.value);
    },
    onKeyDown: (
      event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
      stopFlowKeys(event);
      return event.nativeEvent.isComposing || event.key === "Dead";
    },
    onKeyUp: stopFlowKeys,
  };
}

type InputProps = Omit<React.ComponentProps<"input">, "value"> & {
  value?: string;
  onValueChange?: (value: string) => void;
};

type AreaProps = Omit<React.ComponentProps<"textarea">, "value"> & {
  value?: string;
  onValueChange?: (value: string) => void;
};

export function PlotTextInput({
  className,
  value = "",
  onValueChange,
  onKeyDown,
  onKeyUp,
  onFocus,
  onBlur,
  onCompositionStart,
  onCompositionEnd,
  ...props
}: InputProps) {
  const composed = useComposedValue(value, onValueChange);

  return (
    <input
      {...props}
      lang="pt-BR"
      autoComplete="off"
      autoCorrect="on"
      spellCheck
      value={composed.value}
      className={cn(FLOW_FIELD_CLASS, className)}
      onFocus={(event) => {
        composed.onFocus();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        composed.onBlur(event);
        onBlur?.(event);
      }}
      onCompositionStart={(event) => {
        composed.onCompositionStart();
        onCompositionStart?.(event);
      }}
      onCompositionEnd={(event) => {
        composed.onCompositionEnd(event);
        onCompositionEnd?.(event);
      }}
      onChange={(event) => {
        composed.onChange(event);
      }}
      onKeyDown={(event) => {
        if (composed.onKeyDown(event)) return;
        onKeyDown?.(event);
      }}
      onKeyUp={(event) => {
        composed.onKeyUp(event);
        onKeyUp?.(event);
      }}
    />
  );
}

export function PlotTextArea({
  className,
  value = "",
  onValueChange,
  onKeyDown,
  onKeyUp,
  onFocus,
  onBlur,
  onCompositionStart,
  onCompositionEnd,
  ...props
}: AreaProps) {
  const composed = useComposedValue(value, onValueChange);

  return (
    <textarea
      {...props}
      lang="pt-BR"
      autoComplete="off"
      autoCorrect="on"
      spellCheck
      value={composed.value}
      className={cn(FLOW_FIELD_CLASS, className)}
      onFocus={(event) => {
        composed.onFocus();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        composed.onBlur(event);
        onBlur?.(event);
      }}
      onCompositionStart={(event) => {
        composed.onCompositionStart();
        onCompositionStart?.(event);
      }}
      onCompositionEnd={(event) => {
        composed.onCompositionEnd(event);
        onCompositionEnd?.(event);
      }}
      onChange={(event) => {
        composed.onChange(event);
      }}
      onKeyDown={(event) => {
        if (composed.onKeyDown(event)) return;
        onKeyDown?.(event);
      }}
      onKeyUp={(event) => {
        composed.onKeyUp(event);
        onKeyUp?.(event);
      }}
    />
  );
}

export function PlotEditableTitle({
  value,
  onCommit,
  onActivate,
  ariaLabel,
  className,
  placeholder = "Sem título",
}: {
  value: string;
  onCommit: (title: string) => void;
  onActivate?: () => void;
  ariaLabel: string;
  className?: string;
  placeholder?: string;
}) {
  const [editing, setEditing] = useState(false);
  const ignoreBlurRef = useRef(false);

  function startEdit() {
    onActivate?.();
    setEditing(true);
  }

  if (editing) {
    return (
      <PlotTextInput
        autoFocus
        aria-label={ariaLabel}
        value={value}
        onValueChange={(next) => {
          const normalized = normalizeNFC(next.trim() || placeholder);
          if (normalized !== value) onCommit(normalized);
        }}
        onFocus={(event) => event.currentTarget.select()}
        onBlur={() => {
          if (ignoreBlurRef.current) {
            ignoreBlurRef.current = false;
            return;
          }
          setEditing(false);
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.key === "Dead") return;
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
          if (event.key === "Escape") {
            event.preventDefault();
            ignoreBlurRef.current = true;
            setEditing(false);
          }
        }}
        className={cn("min-w-0 flex-1 bg-transparent outline-none", className)}
      />
    );
  }

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={startEdit}
      className={cn("min-w-0 truncate text-left", className)}
    >
      {value || placeholder}
    </button>
  );
}
