import { css } from "@emotion/react";

/**
 * The card has its own look. Home Assistant's theme variables are set to match,
 * so that shared components inside the card follow it.
 */
const createPalette = (c: {
  background: string;
  surface: string;
  raised: string;
  text: string;
  muted: string;
  accentText: string;
  outline: string;
}) =>
  css({
    "--ab-surface": c.surface,
    "--ab-raised": c.raised,
    "--ab-accent": "#f2b04c",
    "--ab-on-accent": "#17130a",
    "--ab-accent-text": c.accentText,
    "--ab-outline": c.outline,
    "--mmpc-card": c.background,
    "--mmpc-on-card": c.text,
    "--mmpc-on-card-muted": c.muted,
    "--mmpc-on-card-divider": c.raised,
    "--card-background-color": c.background,
    "--secondary-background-color": c.surface,
    "--primary-text-color": c.text,
    "--secondary-text-color": c.muted,
    "--divider-color": c.raised,
    "--icon-primary-color": "currentColor",
    background: c.background,
    color: c.text,
  });

export const palettes = {
  dark: createPalette({
    background: "#101418",
    surface: "#1a1d24",
    raised: "#2a3038",
    text: "#f1f3f6",
    muted: "#a0a7b1",
    accentText: "#f2b04c",
    outline: "#c9ced6",
  }),
  light: createPalette({
    background: "#ffffff",
    surface: "#f1f3f6",
    raised: "#dfe3e9",
    text: "#171b21",
    muted: "#5a626d",
    accentText: "#8a5700",
    outline: "#7b838e",
  }),
};

export const colors = {
  surface: "var(--ab-surface)",
  raised: "var(--ab-raised)",
  accent: "var(--ab-accent)",
  onAccent: "var(--ab-on-accent)",
  /** The accent as text, dark enough to read on a light card */
  accentText: "var(--ab-accent-text)",
  /** Progress that is only for looking at */
  outline: "var(--ab-outline)",
};

/** Touch height: 52 px on a tablet, 44 px on a phone */
export const TOUCH = "var(--ab-touch, 44px)";

export const shared = {
  /** A plain button; add a background and shape */
  button: css({
    border: "none",
    margin: 0,
    font: "inherit",
    color: "inherit",
    cursor: "pointer",
    touchAction: "manipulation",
    WebkitTapHighlightColor: "transparent",
    "&:focus-visible": {
      outline: `2px solid ${colors.accentText}`,
      outlineOffset: 2,
    },
    "&:disabled": { opacity: 0.45, cursor: "not-allowed" },
    "& ha-icon": { pointerEvents: "none" },
  }),
  pill: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: TOUCH,
    boxSizing: "border-box",
    padding: "0 18px",
    borderRadius: 26,
    background: colors.surface,
    fontWeight: 600,
    fontSize: 14,
    whiteSpace: "nowrap",
  }),
  pillRaised: css({ background: colors.raised }),
  selected: css({ background: colors.accent, color: colors.onAccent }),
  ellipsis: css({
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  }),
  eyebrow: css({
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--secondary-text-color)",
  }),
};
