/** An image file and its pixel size. */
export interface Picture {
  src: string;
  width: number;
  height: number;
}

/** The background a logo is drawn on. */
export type LogoTheme = "light" | "dark";
