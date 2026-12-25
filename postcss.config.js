export default {
  plugins: {
    tailwindcss: {},
    // It would remove -webkit-backdrop-filter, which Safari needed until version 18.
    autoprefixer: { remove: false },
  },
};
