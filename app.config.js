module.exports = ({ config }) =>
  process.env.PAGES
    ? { ...config, experiments: { baseUrl: "/offline-shop-visit-tracker" } }
    : config;
