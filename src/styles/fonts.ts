import { Archivo, Hanken_Grotesk } from 'next/font/google';

// `weight` is left unset so both load as variable fonts; `axes` needs that for the width axis.
export const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'swap',
});

export const hanken = Hanken_Grotesk({
  subsets: ['latin'],
  variable: '--font-hanken',
  display: 'swap',
});
