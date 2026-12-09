import { RouteNotFoundView } from "@/components/layout/route-boundaries";

export default function AgentNotFound() {
  return (
    <RouteNotFoundView
      homeHref="/agent"
      homeLabel="Back to assigned cases"
      message="This case or agent view could not be found."
    />
  );
}
