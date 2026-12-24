// Import the helpers from @tanstack/react-query.
import { QueryClient } from "@tanstack/react-query";
// Import the helpers from @tanstack/react-router.
import { createRouter } from "@tanstack/react-router";
// Import the helpers from ./routeTree.gen.
import { routeTree } from "./routeTree.gen";

// Build a fresh router with the generated URL tree. Each leaf renders inside __root's Outlet.
// The Java service is a separate HTTP destination, not a TanStack server-function import.
// Define the callback used by the surrounding render or operation.
export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  // Calculate or store query client for the following steps.
  const queryClient = new QueryClient();

  // Calculate or store router for the following steps.
  const router = createRouter({
    // Pass routeTree to the surrounding call or object.
    routeTree,
    // Define the context field, callback, or option in this contract.
    context: { queryClient },
    // Define the scroll restoration field, callback, or option in this contract.
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    // Define the default preload stale time field, callback, or option in this contract.
    defaultPreloadStaleTime: 0,
    // Close the preceding block or object.
  });

  // Return the computed result to the caller.
  return router;
  // Close the preceding block or object.
};
