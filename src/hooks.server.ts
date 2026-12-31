import type { Handle } from "@sveltejs/kit/hooks";

// Load functions may only read the response headers listed here. The seafloor page reads
// Last-Modified from the published stats to date its content.
export const handle: Handle = ({ event, resolve }) =>
  resolve(event, { filterSerializedResponseHeaders: (name) => name === "last-modified" });
