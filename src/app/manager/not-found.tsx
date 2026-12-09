import { RouteNotFoundView } from "@/components/layout/route-boundaries";

export default function ManagerNotFound() {
  return (
    <RouteNotFoundView
      homeHref="/manager"
      homeLabel="Back to portfolio"
      message="This manager view or case could not be found."
    />
  );
}
