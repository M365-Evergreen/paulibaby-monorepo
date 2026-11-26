// Stateless placeholder matching what is currently deployed to
// `paulibaby-publisher`. Replace with the WYSIWYG playground entry point.
export default {
  async fetch(request) {
    return new Response("Hello world", {
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};
