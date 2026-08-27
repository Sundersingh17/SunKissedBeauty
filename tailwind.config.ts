import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FCF7F1',
        ivoryDeep: '#F5EBE0',
        espresso: '#2B1D18',
        espressoSoft: '#4A362F',
        rosegold: '#B98B73',
        rosegoldLight: '#D8B79C',
        champagne: '#E8D5B7',
        blush: '#EAC9C6',
        plum: '#5C3A45',
      },
      fontFamily: {
        display: ['var(--font-fraunces)', 'serif'],
        body: ['var(--font-manrope)', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 20px 60px -25px rgba(43,29,24,0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
