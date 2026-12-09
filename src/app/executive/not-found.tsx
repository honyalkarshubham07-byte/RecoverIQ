import { RouteNotFoundView } from "@/components/layout/route-boundaries";

export default function ExecutiveNotFound() {
  return (
    <RouteNotFoundView
      homeHref="/executive"
      homeLabel="Back to overview"
      message="This executive report or view could not be found."
    />
  );
}
