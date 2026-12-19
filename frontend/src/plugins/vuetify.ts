import "../styles/layers.css";
import "@mdi/font/css/materialdesignicons.css";
import "vuetify/styles";
import { createVuetify } from "vuetify";
import * as components from "vuetify/components";
import * as directives from "vuetify/directives";
import { pt } from "vuetify/locale";
import { DEFAULT_PRIMARY_COLORS, loadPrimaryColor } from "@/utils/themeStorage";

const storedPrimaryColor = loadPrimaryColor();

export default createVuetify({
   components,
   directives,
   locale: {
      locale: "pt",
      messages: { pt },
   },
   theme: {
      defaultTheme: "system",
      themes: {
         light: {
            dark: false,
            colors: {
               background: "#f3f5f9",
               surface: "#ffffff",
               "surface-bright": "#ffffff",
               "surface-light": "#eef1f6",
               "surface-variant": "#e1e5ee",
               "on-surface-variant": "#1d2433",
               primary: storedPrimaryColor ?? DEFAULT_PRIMARY_COLORS.light,
               "primary-soft": "#e8eaff",
               secondary: "#6b7488",
               info: "#2196f3",
               success: "#2bb38a",
               warning: "#e8a33d",
               error: "#b00020",
               line: "#e1e5ee",
               ink: "#1d2433",
               muted: "#6b7488",
            },
            variables: {
               "border-color": "#e1e5ee",
               "border-opacity": 1,
            },
         },
         dark: {
            dark: true,
            colors: {
               background: "#141824",
               surface: "#1c2233",
               "surface-bright": "#1c2233",
               "surface-light": "#2a3148",
               "surface-variant": "#2a3148",
               "on-surface-variant": "#e8ebf4",
               primary: storedPrimaryColor ?? DEFAULT_PRIMARY_COLORS.dark,
               "primary-soft": "#262c52",
               secondary: "#9aa3ba",
               info: "#2196f3",
               success: "#2bb38a",
               warning: "#e8a33d",
               error: "#cf6679",
               line: "#2a3148",
               ink: "#e8ebf4",
               muted: "#9aa3ba",
            },
            variables: {
               "border-color": "#2a3148",
               "border-opacity": 1,
            },
         },
      },
   },
});
