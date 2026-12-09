/** Serve the static site in /public at the root URL. */
module.exports = {
  async rewrites() {
    return [{ source: "/", destination: "/index.html" }];
  },
};
