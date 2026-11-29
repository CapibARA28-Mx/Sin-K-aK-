import { colors } from './colors';

export const theme = {
  colors,
  spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
  radius: { sm: 8, md: 14, lg: 20 },
  typography: { title: 26, section: 18, body: 15, caption: 12 }
} as const;
